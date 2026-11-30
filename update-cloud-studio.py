from pathlib import Path

def replace_once(path, old, new, label):
    p = Path(path)
    content = p.read_text(encoding="utf-8")
    count = content.count(old)
    if count != 1:
        raise SystemExit(f"{label}: expected 1 match, found {count}.")
    p.write_text(content.replace(old, new, 1), encoding="utf-8")
    print("Updated:", label)

api = "app/api/websites/[id]/route.ts"

replace_once(
    api,
    """      description?: string | null;
      status?: string;
""",
    """      description?: string | null;
      content?: string | null;
      status?: string;
""",
    "API content update type"
)

replace_once(
    api,
    """    if (Object.prototype.hasOwnProperty.call(data, "status")) {
""",
    """    if (Object.prototype.hasOwnProperty.call(data, "content")) {
      if (data.content !== null && typeof data.content !== "string") {
        return Response.json(
          { success: false, message: "Invalid website content." },
          { status: 400, headers }
        );
      }

      if (typeof data.content === "string" && data.content.length > 2000000) {
        return Response.json(
          { success: false, message: "Website content exceeds the 2 MB text limit. Your local draft is still available." },
          { status: 413, headers }
        );
      }

      updates.content = typeof data.content === "string" ? data.content : null;
    }

    if (Object.prototype.hasOwnProperty.call(data, "status")) {
""",
    "API content validation"
)

studio = "app/website-studio/StudioClient.tsx"

replace_once(
    studio,
    """  createdAt: string;
};

const STORAGE_KEY""",
    """  createdAt: string;
  cloudId?: number;
};

const STORAGE_KEY""",
    "Studio cloud ID type"
)

replace_once(
    studio,
    """  }, []);

  // Save projects whenever the list changes.
""",
    """  }, []);

  // Merge database projects into the browser project list.
  useEffect(() => {
    if (!storageLoaded) return;

    let active = true;

    async function loadCloudProjects() {
      try {
        const response = await fetch("/api/websites", {
          method: "GET",
          cache: "no-store",
        });
        const result = await response.json();

        if (!response.ok || !result.success || !Array.isArray(result.websites)) {
          throw new Error(result.message || "Could not load cloud websites.");
        }

        if (!active) return;

        setProjects((current) => {
          const merged = [...current];

          for (const website of result.websites) {
            const cloudId = Number(website.id);
            if (!Number.isSafeInteger(cloudId) || cloudId <= 0) continue;

            const existingIndex = merged.findIndex(
              (project) => project.cloudId === cloudId
            );

            const cloudProject: Project = {
              id: existingIndex >= 0 ? merged[existingIndex].id : `cloud-${cloudId}`,
              cloudId,
              name: String(website.name || "Untitled Website"),
              category: existingIndex >= 0 ? merged[existingIndex].category : "Other",
              method: existingIndex >= 0 ? merged[existingIndex].method : "Visual Builder",
              status: String(website.status || "DRAFT") === "ARCHIVED" ? "Archived" : "Draft",
              createdAt: website.createdAt || new Date().toISOString(),
            };

            if (existingIndex >= 0) {
              merged[existingIndex] = { ...merged[existingIndex], ...cloudProject };
            } else {
              merged.push(cloudProject);
            }
          }

          return merged;
        });
      } catch (error) {
        console.error("Cloud project loading failed:", error);
      }
    }

    loadCloudProjects();

    return () => {
      active = false;
    };
  }, [storageLoaded]);

  // Save projects whenever the list changes.
""",
    "Studio cloud project loading"
)

replace_once(
    studio,
    """  // Create a new project.
  const createProject = () => {
    if (!siteName.trim()) return;

    const newProject: Project = {
      id: `website-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}`,
      name: siteName.trim(),
      category,
      method,
      status: "Draft",
      createdAt: new Date().toISOString(),
    };

    setProjects((previous) => [...previous, newProject]);

    setSiteName("");
    setShowCreator(false);
    setActiveTab("My Websites");
  };

  // Rename an existing project.
  const renameProject = (project: Project) => {
    const newName = window.prompt(
      "Enter a new name for this website:",
      project.name
    );

    if (newName === null || !newName.trim()) return;

    setProjects((previous) =>
      previous.map((item) =>
        item.id === project.id
          ? { ...item, name: newName.trim() }
          : item
      )
    );
  };

  // Delete a project.
  const deleteProject = (project: Project) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setProjects((previous) =>
      previous.filter((item) => item.id !== project.id)
    );
  };
""",
    """  // Create a local project, then attach its database record.
  const createProject = async () => {
    if (!siteName.trim()) return;

    const newProject: Project = {
      id: `website-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: siteName.trim(),
      category,
      method,
      status: "Draft",
      createdAt: new Date().toISOString(),
    };

    setProjects((previous) => [...previous, newProject]);
    setSiteName("");
    setShowCreator(false);
    setActiveTab("My Websites");

    try {
      const response = await fetch("/api/websites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newProject.name,
          description: newProject.category,
        }),
      });
      const result = await response.json();

      if (!response.ok || !result.success || !result.website?.id) {
        throw new Error(result.message || "Cloud project creation failed.");
      }

      setProjects((previous) =>
        previous.map((item) =>
          item.id === newProject.id
            ? { ...item, cloudId: Number(result.website.id) }
            : item
        )
      );
    } catch (error) {
      console.error("Cloud project creation failed:", error);
      window.alert("The project was saved in this browser, but cloud creation failed. Please check your connection and try again.");
    }
  };

  // Rename locally and update the cloud record when available.
  const renameProject = async (project: Project) => {
    const newName = window.prompt(
      "Enter a new name for this website:",
      project.name
    );

    if (newName === null || !newName.trim()) return;

    const trimmedName = newName.trim();

    if (project.cloudId) {
      try {
        const response = await fetch(`/api/websites/${project.cloudId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: trimmedName }),
        });
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Cloud rename failed.");
        }
      } catch (error) {
        console.error("Cloud rename failed:", error);
        window.alert("The website could not be renamed in the cloud. Your project name was not changed.");
        return;
      }
    }

    setProjects((previous) =>
      previous.map((item) =>
        item.id === project.id ? { ...item, name: trimmedName } : item
      )
    );
  };

  // Archive in the cloud before removing the local project card.
  const deleteProject = async (project: Project) => {
    const confirmed = window.confirm(
      `Are you sure you want to archive "${project.name}"? Its cloud data will be preserved.`
    );

    if (!confirmed) return;

    if (project.cloudId) {
      try {
        const response = await fetch(`/api/websites/${project.cloudId}`, {
          method: "DELETE",
        });
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Cloud archive failed.");
        }
      } catch (error) {
        console.error("Cloud archive failed:", error);
        window.alert("The website could not be archived in the cloud. It has been kept in your project list.");
        return;
      }
    }

    setProjects((previous) =>
      previous.filter((item) => item.id !== project.id)
    );
  };
""",
    "Studio cloud create, rename and archive"
)

print("All requested API and Studio changes were applied.")
