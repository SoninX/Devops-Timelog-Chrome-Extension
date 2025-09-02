# Developer Time Logger for Azure DevOps

![Language](https://img.shields.io/badge/Language-JavaScript-yellow.svg)
![Platform](https://img.shields.io/badge/Platform-Chrome-blue.svg)
![Database](https://img.shields.io/badge/Database-Supabase-brightgreen.svg)
![License](https://img.shields.io/badge/License-MIT-green.svg)

A Chrome extension designed to streamline time tracking for developers working within Azure DevOps. This tool provides a seamless way to log time against specific work items, fetch detailed hierarchical information, and sync daily logs to a central database for team visibility and reporting.

## Key Features

- **Automatic Work Item Detection**: Navigating to an Azure DevOps work item page automatically prepares the extension to log time for that specific item.
- **Rich Data & Hierarchy Fetching**: Uses the Azure DevOps API to pull comprehensive details, including the work item's state, assigned user, and its parent hierarchy (User Story, Feature, and Epic).
- **Local-First Workflow**: Time logs are first saved locally in the browser. This allows for quick additions, edits, and deletions throughout the day before finalizing.
- **Centralized Database Sync**: With the click of a button, all of the day's local logs can be sent to a central Supabase database, providing a permanent and shared record of work.
- **Daily Log Viewing**: Easily view, filter, and review all time logs for any given day directly within the extension's popup.

## How It Works

The extension follows a robust two-step process for logging time:
1.  **Local Logging**: When a user adds a time log, the extension fetches all necessary details from the Azure DevOps API and saves the complete record to the browser's local storage. The user can continue to add, edit, or delete these local entries.
2.  **Database Sync**: At the end of the day, or whenever ready, the user can press the "Send Daily Logs to Database" button. This action gathers all logs for the selected date from local storage and upserts them into a central Supabase database, preventing any duplicate entries.

---

## Setup Guide

Follow these steps to set up the extension for development or personal use. This guide was collaboratively developed with **Coding partner**.

### Phase 1: Supabase Database Setup

This project uses Supabase as its central database.

1.  **Create a Supabase Account and Project**:
    * Go to [supabase.com](https://supabase.com) and sign up.
    * Once on the dashboard, click **"New project"**.
    * Give your project a **Name** (e.g., "Time Logger") and generate a secure **Database Password**. Store this password somewhere safe.
    * Choose a **Region** and click **"Create new project"**.

2.  **Create the `timelogs` Table**:
    * Navigate to the **Table Editor** (table icon) in the left sidebar.
    * Click **"Create a new table"**.
    * Set the **Name** to `timelogs`.
    * **Important**: Uncheck **"Enable Row Level Security (RLS)"** for now to simplify initial setup.

3.  **Define Table Columns**:
    * Use the "Add column" button to create the following columns:

| Column Name | Type | Default Value | Is Nullable? |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | `gen_random_uuid()` | No |
| `created_at` | `timestampz` | `now()` | No |
| `ProjectName` | `text` | | Yes |
| `WorkItem` | `int8` | | Yes |
| ... *(and all other columns as specified in your list)* | ... | | Yes |
| `timestamp` | `text` | (leave blank) | No |

4.  **Add Unique Constraint for Timestamps**:
    * To prevent duplicate log entries, we need to ensure each `timestamp` is unique.
    * Go to the **Database** section, then **Migrations**.
    * Click **"New migration"**, name it `add unique constraint`, and paste the following SQL:
        ```sql
        ALTER TABLE public.timelogs
        ADD CONSTRAINT timelogs_timestamp_key UNIQUE (timestamp);
        ```
    * Click **"Create migration"**.

5.  **Get API Keys**:
    * In your Supabase project, go to **Project Settings** (gear icon) > **API**.
    * Copy your **Project URL** and the **`anon` public key**. You will need these for the extension setup.

### Phase 2: Chrome Extension Setup

1.  **Clone or Download the Repository**: Get the project files onto your local machine.
2.  **Download the Supabase Library**:
    * Click this link: [https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2](https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2)
    * Right-click and "Save As..." the file into your project folder. Name it **`supabase.js`**.
3.  **Configure Supabase Client**:
    * Create a new file in the project folder named `supabaseService.js`.
    * Paste the following code into it, adding the URL and key you copied from your Supabase project:
      ```javascript
      // supabaseService.js
      (() => {
          const SUPABASE_URL = 'YOUR_SUPABASE_URL'; 
          const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';
      
          if (!window.supabase) {
              console.error("Supabase library not loaded.");
              return;
          }
      
          const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
          window.supabaseClient = supabaseClient;
      })();
      ```
4.  **Load the Extension in Chrome**:
    * Open Chrome and navigate to `chrome://extensions`.
    * Enable "Developer mode" in the top-right corner.
    * Click "Load unpacked" and select your project folder.

---

## Built With

* [**Azure DevOps**](https://azure.microsoft.com/en-us/products/devops) - The target platform for time logging.
* [**Supabase**](https://supabase.com/) - Open source Firebase alternative for the database and backend.
* [**PostgreSQL**](https://www.postgresql.org/) - The powerful, open source relational database powering our Supabase instance.
* **Plain JavaScript, HTML, and CSS** - For a lightweight and fast extension experience.

## License

This project is licensed under the MIT License. See the `LICENSE` file for details.
