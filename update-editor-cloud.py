from pathlib import Path

editor_path = Path("app/website-studio/editor/EditorClient.tsx")
preview_path = Path("app/website-studio/preview/PreviewClient.tsx")

editor = editor_path.read_text(encoding="utf-8")
preview = preview_path.read_text(encoding="utf-8")

def replace_once(source, old, new, label):
    count = source.count(old)
    if count != 1:
        raise RuntimeError(f"{label}: expected exactly 1 match, found {count}")
    return source.replace(old, new, 1)

def replace_region(source, start, end, replacement, label):
    start_count = source.count(start)
    if start_count != 1:
        raise RuntimeError(f"{label}: start marker count is {start_count}")
    start_index = source.index(start)
    end_index = source.find(end, start_index)
    if end_index < 0:
        raise RuntimeError(f"{label}: end marker not found")
    return source[:start_index] + replacement + source[end_index:]

# ---------------------------------------------------------
# EDITOR: project metadata and cloud states
# ---------------------------------------------------------

editor = replace_once(
    editor,
    '''type WebsiteProject = {
  id: string;
  name: string;
  category: string;
  method: string;
  status: string;
  createdAt: string;
};''',
    '''type WebsiteProject = {
  id: string;
  name: string;
  category: string;
  method: string;
  status: string;
  createdAt: string;
  cloudId?: number;
};''',
    "Editor project type"
)

editor = replace_once(
    editor,
    '''  const [projectId, setProjectId] = useState<string | null>(null);
  const [draftKey, setDraftKey] = useState<string | null>(null);''',
    '''  const [projectId, setProjectId] = useState<string | null>(null);
  const [draftKey, setDraftKey] = useState<string | null>(null);
  const [cloudId, setCloudId] = useState<number | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    "idle" | "syncing" | "saved" | "error"
  >("idle");''',
    "Editor cloud state"
)

# ---------------------------------------------------------
# EDITOR: local-first restore, cloud fallback
# ---------------------------------------------------------

restore_start = "        // Retrieve the selected project from dashboard storage."
restore_end = '        setSaveStatus("saved");'

restore_replacement = '''        // Retrieve the selected project from dashboard storage.
        let selectedCloudId: number | null = null;

        if (currentProjectId) {
          try {
            const storedProjects = localStorage.getItem(
              PROJECTS_STORAGE_KEY
            );

            if (storedProjects) {
              const projects: WebsiteProject[] = JSON.parse(storedProjects);

              const selectedProject = projects.find(
                (project) => project.id === currentProjectId
              );

              if (selectedProject && active) {
                setWebsiteName(selectedProject.name);

                const parsedCloudId = Number(selectedProject.cloudId);

                if (
                  Number.isSafeInteger(parsedCloudId) &&
                  parsedCloudId > 0
                ) {
                  selectedCloudId = parsedCloudId;
                  setCloudId(parsedCloudId);
                }
              }
            }
          } catch (error) {
            console.error("Could not retrieve project details:", error);
          }
        }

        // Always prefer this browser's local draft.
        const draft = await loadWebsiteDraft(currentDraftKey);

        if (!active) return;

        if (draft) {
          setWebsiteName(draft.websiteName);
          setHeadline(draft.headline);
          setDescription(draft.description);
          setBackgroundColor(draft.backgroundColor);
          setPrimaryColor(draft.primaryColor);
          setPreviewMode(draft.previewMode);
          setSections(draft.sections);
        } else if (selectedCloudId) {
          // Recover from the cloud only when no local draft exists.
          try {
            const response = await fetch(
              `/api/websites/${selectedCloudId}`,
              { cache: "no-store" }
            );

            if (!response.ok) {
              throw new Error("Cloud draft could not be retrieved.");
            }

            const result = await response.json();
            const content = result.website?.content;

            if (typeof content === "string" && content.length > 0) {
              const cloudDraft = JSON.parse(content) as EditorDraft;

              if (
                typeof cloudDraft.websiteName === "string" &&
                Array.isArray(cloudDraft.sections)
              ) {
                if (!active) return;

                setWebsiteName(cloudDraft.websiteName);
                setHeadline(cloudDraft.headline || "");
                setDescription(cloudDraft.description || "");
                setBackgroundColor(cloudDraft.backgroundColor || "#ffffff");
                setPrimaryColor(cloudDraft.primaryColor || "#1d4ed8");
                setPreviewMode(cloudDraft.previewMode || "desktop");
                setSections(cloudDraft.sections);
                setCloudSyncStatus("saved");
              }
            }
          } catch (error) {
            console.error("Cloud draft recovery failed:", error);
            if (active) setCloudSyncStatus("error");
          }
        }

        if (active) setSaveStatus("saved");'''

editor = replace_region(
    editor,
    restore_start,
    restore_end,
    restore_replacement,
    "Editor restore"
)

# ---------------------------------------------------------
# EDITOR: local save first, then cloud synchronization
# ---------------------------------------------------------

autosave_start = '''  useEffect(() => {
    if (!draftLoaded || !draftKey) return;'''

autosave_end = '''  /* -------------------------------------------------------
     FILTER STOCK IMAGES'''

autosave_replacement = '''  useEffect(() => {
    if (!draftLoaded || !draftKey) return;

    const draft: EditorDraft = {
      websiteName,
      headline,
      description,
      backgroundColor,
      primaryColor,
      previewMode,
      sections,
    };

    setSaveStatus("saving");

    const saveTimer = window.setTimeout(async () => {
      try {
        // Local IndexedDB is always saved first.
        await saveWebsiteDraft(draft, draftKey);
        setSaveStatus("saved");

        // Then synchronize the same draft to PostgreSQL.
        if (cloudId) {
          setCloudSyncStatus("syncing");

          try {
            const response = await fetch(`/api/websites/${cloudId}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                content: JSON.stringify(draft),
              }),
            });

            if (!response.ok) {
              const result = await response.json().catch(() => null);
              throw new Error(
                result?.message || "Cloud synchronization failed."
              );
            }

            setCloudSyncStatus("saved");
          } catch (cloudError) {
            console.error("Cloud synchronization failed:", cloudError);
            setCloudSyncStatus("error");
            // The local draft remains safely saved.
          }
        } else {
          setCloudSyncStatus("idle");
        }
      } catch (error) {
        console.error("Automatic local saving failed:", error);
        setSaveStatus("error");
      }
    }, 700);

    return () => window.clearTimeout(saveTimer);
  }, [
    draftLoaded,
    draftKey,
    cloudId,
    websiteName,
    headline,
    description,
    backgroundColor,
    primaryColor,
    previewMode,
    sections,
  ]);

'''

editor = replace_region(
    editor,
    autosave_start,
    autosave_end,
    autosave_replacement,
    "Editor autosave"
)

# ---------------------------------------------------------
# EDITOR: separate cloud status indicator
# ---------------------------------------------------------

indicator_anchor = '''            </span>

            <button
              type="button"
              onClick={resetEditor}'''

indicator_replacement = '''            </span>

            {cloudId && (
              <span
                className={`rounded-lg px-3 py-2 text-xs font-bold ${
                  cloudSyncStatus === "saved"
                    ? "bg-green-50 text-green-700"
                    : cloudSyncStatus === "error"
                      ? "bg-red-50 text-red-700"
                      : "bg-amber-50 text-amber-700"
                }`}
              >
                {cloudSyncStatus === "idle" && "Cloud: Waiting"}
                {cloudSyncStatus === "syncing" && "Cloud: Syncing..."}
                {cloudSyncStatus === "saved" && "Cloud: Synced"}
                {cloudSyncStatus === "error" && "Cloud: Sync Failed"}
              </span>
            )}

            <button
              type="button"
              onClick={resetEditor}'''

editor = replace_once(
    editor,
    indicator_anchor,
    indicator_replacement,
    "Editor cloud indicator"
)

# ---------------------------------------------------------
# PREVIEW: add cloud ID to project metadata
# ---------------------------------------------------------

preview = replace_once(
    preview,
    '''type Project = {
  id: string;
  name: string;
  category: string;
  method: string;
  status: string;
  createdAt: string;
};''',
    '''type Project = {
  id: string;
  name: string;
  category: string;
  method: string;
  status: string;
  createdAt: string;
  cloudId?: number;
};''',
    "Preview project type"
)

# ---------------------------------------------------------
# PREVIEW: local-first, cloud-fallback loading
# ---------------------------------------------------------

preview_start = '''  useEffect(() => {
    async function loadPreview() {'''

preview_end = '''  const websiteName = draft?.websiteName || "My Website";'''

preview_replacement = '''  useEffect(() => {
    let active = true;

    async function loadPreview() {
      try {
        const params = new URLSearchParams(window.location.search);
        const currentProjectId = params.get("projectId");

        if (!active) return;
        setProjectId(currentProjectId);

        const draftKey = getDraftKey(currentProjectId);

        // Prefer the local IndexedDB draft.
        const savedDraft = await loadWebsiteDraft(draftKey);

        if (!active) return;

        if (savedDraft) {
          setDraft(savedDraft);
          return;
        }

        // Only use cloud recovery when no local draft exists.
        if (currentProjectId) {
          try {
            const storedProjects = localStorage.getItem(
              PROJECTS_STORAGE_KEY
            );

            const projects: Project[] = storedProjects
              ? JSON.parse(storedProjects)
              : [];

            const selectedProject = projects.find(
              (project) => project.id === currentProjectId
            );

            const cloudId = Number(selectedProject?.cloudId);

            if (Number.isSafeInteger(cloudId) && cloudId > 0) {
              const response = await fetch(`/api/websites/${cloudId}`, {
                cache: "no-store",
              });

              if (!response.ok) {
                throw new Error("Cloud website could not be retrieved.");
              }

              const result = await response.json();
              const content = result.website?.content;

              if (typeof content === "string" && content.length > 0) {
                const cloudDraft = JSON.parse(content) as EditorDraft;

                if (
                  typeof cloudDraft.websiteName === "string" &&
                  Array.isArray(cloudDraft.sections)
                ) {
                  if (!active) return;
                  setDraft(cloudDraft);
                  return;
                }
              }
            }
          } catch (cloudError) {
            console.error("Preview cloud recovery failed:", cloudError);
          }
        }

        setError(
          "No saved website draft was found. Open the Visual Editor and make sure your changes have been saved."
        );
      } catch (err) {
        console.error("Preview loading error:", err);

        if (active) {
          setError(
            "We couldn't load this website preview. Please return to the editor and try again."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPreview();

    return () => {
      active = false;
    };
  }, []);

'''

preview = replace_region(
    preview,
    preview_start,
    preview_end,
    preview_replacement,
    "Preview loader"
)

# All validations passed. Write both files.
editor_path.write_text(editor, encoding="utf-8")
preview_path.write_text(preview, encoding="utf-8")

print("Updated Editor project cloud ID.")
print("Updated Editor local-first/cloud-fallback recovery.")
print("Updated Editor local-first autosave and PostgreSQL sync.")
print("Added separate cloud synchronization indicator.")
print("Updated Preview project cloud ID.")
print("Updated Preview local-first/cloud-fallback recovery.")
print("Both files updated successfully.")
