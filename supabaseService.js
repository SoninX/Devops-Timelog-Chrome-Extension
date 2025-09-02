// supabaseService.js

// This is a self-contained module for all Supabase interactions.
// It creates its own client and exposes functions to the global scope.

(() => {
    // IMPORTANT: REPLACE with your actual Supabase URL and Anon Key
    const SUPABASE_URL = 'YOUR_SUPABASE_URL'; 
    const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';

    // Check if the main Supabase library is loaded
    if (!window.supabase) {
        console.error("Supabase library not loaded. Make sure the CDN script tag is in popup.html before this script.");
        return;
    }

    // Initialize the client inside this private scope.
    const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    /**
     * Sends a batch of logs to the Supabase database.
     * This function is attached to the global window object so popup.js can call it.
     */
    window.sendLogsToSupabase = async function(logs) {
        try {
            if (!logs || logs.length === 0) {
                return { success: true, message: "No new logs to send." };
            }
            if (!supabaseClient) {
                throw new Error("Supabase client could not be initialized.");
            }

            const { data, error } = await supabaseClient
                .from('timelogs')
                .upsert(logs, { onConflict: 'timestamp' });

            if (error) {
                console.error("Supabase error sending logs:", error);
                throw error;
            }

            return { success: true, count: logs.length };

        } catch (err) {
            console.error("Error in sendLogsToSupabase:", err);
            return { success: false, error: err };
        }
    };
})();