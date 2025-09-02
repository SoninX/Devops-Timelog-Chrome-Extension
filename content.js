// content.js
;(() => {
  const extractWorkItemInfo = () => {
    const url = window.location.href;
    const workItemMatch = url.match(/https:\/\/dev\.azure\.com\/([^/]+)\/([^/]+)\/_workitems\/edit\/(\d+)/);

    if (workItemMatch) {
      const [, org, project, workItemId] = workItemMatch;
      
      try {
        // Find the script tag containing the page's data
        const dataProviderScript = document.getElementById("dataProviders");
        if (!dataProviderScript) {
          console.error("Time Logger Extension: Data provider script not found.");
          return false;
        }

        // Parse the JSON data from the script tag
        const pageData = JSON.parse(dataProviderScript.textContent);
        
        // Navigate through the JSON to the work item data
        const workItemDataProvider = pageData.data["ms.vss-work-web.work-item-data-provider"];
        if (!workItemDataProvider || !workItemDataProvider["work-item-data"]) {
            console.error("Time Logger Extension: Work item data not found in JSON.");
            return false;
        }
        const fields = workItemDataProvider["work-item-data"].fields;

        // Extract details using their known field IDs from the JSON
        // 1: Title, 24: Assigned To, 2: State, -7: Area Path, -105: Iteration Path, 29634014: Priority
        const workItemInfo = {
          id: Number.parseInt(workItemId),
          title: fields["1"] || 'N/A',
          organization: decodeURIComponent(org),
          project: decodeURIComponent(project),
          assignedTo: fields["24"] ? fields["24"].distinctDisplayName.split(' <')[0] : 'Unassigned',
          state: fields["2"] || 'N/A',
          area: fields["-7"] || 'N/A',
          iteration: fields["-105"] || 'N/A',
          priority: fields["29634014"] ? String(fields["29634014"]) : 'N/A',
        };

        // Send the reliably extracted data to the background script
        chrome.runtime.sendMessage({
          type: "WORK_ITEM_DETECTED",
          workItem: workItemInfo,
        });

      } catch (error) {
        console.error("Time Logger Extension: Failed to parse work item data from JSON.", error);
        return false;
      }

      return true;
    }
    return false;
  };

  const clearWorkItem = () => {
    chrome.runtime.sendMessage({ type: "CLEAR_WORK_ITEM" });
  };

  const runDetection = () => {
    // A small delay to ensure the dataProviders script is in the DOM
    setTimeout(() => {
        if (!extractWorkItemInfo()) {
            clearWorkItem();
        }
    }, 500);
  };

  // Listen for messages from the background script
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "RUN_DETECTION") {
      runDetection();
      sendResponse({ success: true });
    }
    return true;
  });

  // Run detection on initial script injection
  runDetection();
})();