import { createContext, useContext, useEffect, useRef, useState } from "react";
import { createBrowserRouter, Outlet, RouterProvider, useLocation } from "react-router";
import { api, canSee, changeProject, isConnected, previewUser } from "./model";
import type { Action, AuthFields, Project, Role, User } from "./model";
import { About, Auth, Home, NotFound, PublicLayout } from "./Public";
import { changeAccess, changeFollowUps, collegeProjects, resolvePreviewUser } from "./governance";
import type {
  AccessChange,
  AccessDirectory,
  DeanOverview,
  FollowUp,
  FollowUpAction,
} from "./governance";

type Store = {
  user: User | null;
  projects: Project[];
  loading: boolean;
  loadError: string;
  refresh: () => Promise<void>;
  preview: (role: Role, email?: string) => User;
  signIn: (fields: AuthFields) => Promise<User>;
  signOut: () => Promise<void>;
  change: (id: string | undefined, action: Action) => Promise<Project>;
  accessDirectory: AccessDirectory;
  updateAccess: (action: AccessChange) => void;
  deanOverview: DeanOverview;
  updateFollowUps: (action: FollowUpAction) => void;
};
const Context = createContext<Store | null>(null);
export const useStore = () => {
  const store = useContext(Context);
  if (!store) throw new Error("Workspace context is unavailable.");
  return store;
};

function Root() {
  const [user, setUser] = useState<User | null>(null);
  const [allProjects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(isConnected);
  const [loadError, setLoadError] = useState("");
  const [directory, setDirectory] = useState<AccessDirectory>({ profiles: [], activity: [] });
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const previewEmails = useRef<Partial<Record<Role, string>>>({});
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  useEffect(() => {
    if (!isConnected) return;
    api
      .session()
      .then(setUser)
      .catch((error) => {
        if (error.status !== 401)
          setLoadError("Could not check your session. Please try signing in again.");
      })
      .finally(() => setLoading(false));
  }, []);
  async function refresh() {
    if (!isConnected || !user || user.role === "admin" || user.role === "dean") return;
    setLoading(true);
    setLoadError("");
    try {
      setProjects(await api.projects());
    } catch (error) {
      setLoadError((error as Error).message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    if (user && isConnected) void refresh();
  }, [user]);
  const scopedProjects = !isConnected && user ? collegeProjects(allProjects, user) : [];
  const store: Store = {
    user,
    projects: user
      ? allProjects.filter(
          (p) => canSee(p, user) && (user.role === "student" || p.status !== "draft"),
        )
      : [],
    loading,
    loadError,
    refresh,
    preview: (role, email) => {
      const fallback = previewUser(role);
      const address = email?.toLowerCase().trim() || previewEmails.current[role] || fallback.email;
      const next = resolvePreviewUser(role, address, directory);
      if (email) previewEmails.current[role] = address;
      setUser(next);
      return next;
    },
    accessDirectory: user?.role === "admin" ? directory : { profiles: [], activity: [] },
    updateAccess: (action) => {
      if (!user || isConnected) throw new Error("Preview access is unavailable.");
      setDirectory(changeAccess(directory, action, user));
    },
    deanOverview: {
      projects: scopedProjects,
      followUps: followUps.filter((item) => scopedProjects.some(({ id }) => id === item.projectId)),
    },
    updateFollowUps: (action) => {
      if (!user || isConnected) throw new Error("Preview follow-ups are unavailable.");
      setFollowUps(changeFollowUps(followUps, scopedProjects, action, user));
    },
    signIn: async (fields) => {
      const next = await api.signIn(fields);
      setProjects([]);
      setUser(next);
      return next;
    },
    signOut: async () => {
      if (isConnected) {
        await api.signOut();
        setProjects([]);
      }
      setUser(null);
      setLoadError("");
    },
    change: async (id, action) => {
      if (!user) throw new Error("Sign in to continue.");
      const updated = isConnected
        ? await api.change(id, action)
        : changeProject(
            allProjects.find((p) => p.id === id),
            action,
            user,
          );
      setProjects((old) =>
        old.some((p) => p.id === updated.id)
          ? old.map((p) => (p.id === updated.id ? updated : p))
          : [updated, ...old],
      );
      return updated;
    },
  };
  return (
    <Context.Provider value={store}>
      <Outlet />
    </Context.Provider>
  );
}

const router = createBrowserRouter([
  {
    path: "/",
    Component: Root,
    children: [
      {
        Component: PublicLayout,
        children: [
          { index: true, Component: Home },
          { path: "about", Component: About },
          {
            path: "research",
            lazy: async () => ({ Component: (await import("./Research")).Research }),
          },
          {
            path: "assistant",
            lazy: async () => ({ Component: (await import("./Research")).ResearchAssistant }),
          },
          { path: "*", Component: NotFound },
        ],
      },
      { path: "login", Component: Auth },
      { path: "signup", element: <Auth register /> },
      {
        path: "workspace/:role",
        lazy: async () => ({ Component: (await import("./Workspace")).WorkspaceLayout }),
        children: [
          {
            index: true,
            lazy: async () => ({ Component: (await import("./Workspace")).Dashboard }),
          },
          {
            path: ":page",
            lazy: async () => ({ Component: (await import("./Workspace")).Dashboard }),
          },
        ],
      },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
