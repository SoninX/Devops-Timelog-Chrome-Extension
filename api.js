// api.js

/**
 * A helper function to remove HTML tags from a string.
 * This is used to clean up the description fields from the API.
 */
function stripHtml(html) {
  if (!html) return "";
  const tmp = document.createElement("DIV");
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || "";
}

/**
 * Fetches the display name of the logged-in user.
 * Caches the user's profile in local storage to minimize API calls.
 */
async function fetchDeveloperName() {
  try {
    const cachedProfile = await chrome.storage.local.get(["adoProfile"]);
    if (cachedProfile?.adoProfile?.displayName) {
      return cachedProfile.adoProfile.displayName;
    }

    const response = await fetch(
      "https://app.vssps.visualstudio.com/_apis/profile/profiles/me?api-version=7.1-preview.3",
      {
        method: "GET",
        credentials: "include",
        headers: { "Accept": "application/json" }
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch ADO profile: ${response.status}`);
    }

    const profile = await response.json();
    await chrome.storage.local.set({ adoProfile: profile });
    return profile.displayName;
  } catch (err) {
    console.error("Error in fetchDeveloperName:", err);
    return "N/A"; // Return "N/A" on failure
  }
}

/**
 * Fetches the complete details for a single work item by its ID.
 * It authenticates using the user's current browser session.
 */
async function fetchWorkItemDetailsById(organization, project, workItemId) {
  if (!organization || !project || !workItemId) {
    console.error("Missing organization, project, or workItemId for API call");
    return {};
  }
  const url = `https://dev.azure.com/${organization}/${project}/_apis/wit/workitems/${workItemId}?api-version=7.0`;
  
  try {
    const response = await fetch(url, {
      method: "GET",
      credentials: "include", 
      headers: { "Accept": "application/json" }
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    const workItem = await response.json();
    
    return {
      title: workItem.fields?.["System.Title"] ?? null,
      type: workItem.fields?.["System.WorkItemType"] ?? null,
      state: workItem.fields?.["System.State"] ?? null,
      assignedTo: workItem.fields?.["System.AssignedTo"]?.displayName ?? null,
      iterationPath: workItem.fields?.["System.IterationPath"] ?? null,
      tags: workItem.fields?.["System.Tags"] ?? null,
      description: stripHtml(workItem.fields?.["System.Description"])
    };
  } catch (error) {
    console.error(`[fetchWorkItemDetailsById] Error fetching work item ${workItemId}:`, error);
    return {}; 
  }
}

/**
 * Fetches the work item's parent hierarchy (User Story, Feature, Epic).
 */
async function fetchWorkItemHierarchy(workItemId, organization, project) {
  let hierarchy = { userStory: null, feature: null, epic: null };

  try {
    let currentId = workItemId;

    for (let i = 0; i < 5 && currentId; i++) {
      const url = `https://dev.azure.com/${organization}/${project}/_apis/wit/workitems/${currentId}?$expand=relations&api-version=7.0`;
      const response = await fetch(url, {
        method: "GET",
        credentials: "include",
        headers: { "Accept": "application/json" }
      });

      if (!response.ok) break;

      const currentItem = await response.json();
      const type = currentItem.fields["System.WorkItemType"];
      const title = currentItem.fields["System.Title"];
      const description = stripHtml(currentItem.fields["System.Description"]);

      if (type === "User Story" && !hierarchy.userStory) {
        hierarchy.userStory = { id: currentItem.id, title, description };
      } else if (type === "Feature" && !hierarchy.feature) {
        hierarchy.feature = { id: currentItem.id, title };
      } else if (type === "Epic" && !hierarchy.epic) {
        hierarchy.epic = { id: currentItem.id, title };
      }
      
      const parentRelation = currentItem.relations?.find(r => r.rel === "System.LinkTypes.Hierarchy-Reverse");
      currentId = parentRelation ? parentRelation.url.split('/').pop() : null;
    }
  } catch (err) {
    console.error("[fetchWorkItemHierarchy] Error:", err);
  }
  return hierarchy;
}

// --- Functions for populating dropdowns (still require PAT) ---
function getAuthHeaders(pat) {
  const headers = new Headers();
  headers.append("Authorization", "Basic " + btoa(":" + pat));
  headers.append("Accept", "application/json");
  return headers;
}
async function fetchProjects(pat, org) {
  const response = await fetch(`https://dev.azure.com/${org}/_apis/projects?api-version=7.0`, {
    headers: getAuthHeaders(pat),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  return response.json();
}
async function fetchWorkItems(pat, org, projectId, query) {
  const wiqlQuery = { query };
  const wiqlResponse = await fetch(`https://dev.azure.com/${org}/${projectId}/_apis/wit/wiql?api-version=7.0`, {
    method: "POST",
    headers: { ...getAuthHeaders(pat), "Content-Type": "application/json" },
    body: JSON.stringify(wiqlQuery),
  });
  if (!wiqlResponse.ok) throw new Error(`WIQL query failed: ${wiqlResponse.status}`);
  const wiqlData = await wiqlResponse.json();
  const workItemIds = wiqlData.workItems.map((wi) => wi.id).slice(0, 50);
  if (workItemIds.length > 0) {
    const detailsResponse = await fetch(
      `https://dev.azure.com/${org}/_apis/wit/workitems?ids=${workItemIds.join(",")}&api-version=7.0`,
      { headers: getAuthHeaders(pat) }
    );
    if (detailsResponse.ok) return detailsResponse.json();
  }
  return { value: [] };
}