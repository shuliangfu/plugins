/**
 * Transfer used inside a DataPanel view to assign or exclude
 * child roles, permissions, and routes.
 * Always refreshes from the children API; view data is only a seed so lists can appear immediately.
 */
import { createSignal, onMount, type Signal } from "@dreamer/view";
import { Skeleton, Tabs, Transfer } from "@dreamer/ui-view";
import { type PageLocale, pageTr } from "./page-i18n.ts";

interface Catalog {
  roleIds?: string[];
  permissionIds?: string[];
  routes?: string[];
  roleExcludeIds?: string[];
  permissionExcludeIds?: string[];
  routeExcludes?: string[];
  roles?: Array<{ id: string; name: string; code?: string }>;
  permissions?: Array<{ id: string; name: string }>;
  catalogRoles?: Array<{ id: string; name: string }>;
  catalogPermissions?: Array<{ id: string; name: string }>;
  managedRoutes?: Array<{ path: string }>;
}

function asRecord(item: unknown): Record<string, unknown> | undefined {
  return item && typeof item === "object"
    ? item as Record<string, unknown>
    : undefined;
}

function namedEntries(
  items: unknown,
): Array<{ id: string; name: string }> {
  if (!Array.isArray(items)) return [];
  const out: Array<{ id: string; name: string }> = [];
  for (const item of items) {
    const rec = asRecord(item);
    const id = rec ? String(rec.id ?? "") : "";
    if (!id) continue;
    out.push({ id, name: String(rec?.name ?? id) });
  }
  return out;
}

function routeEntries(
  items: unknown,
): Array<{ path: string }> {
  if (!Array.isArray(items)) return [];
  const out: Array<{ path: string }> = [];
  for (const item of items) {
    const rec = asRecord(item);
    const path = rec ? String(rec.path ?? "") : "";
    if (path) out.push({ path });
  }
  return out;
}

function allowKeys(data: Catalog | undefined): string[] {
  return [
    ...(data?.roleIds ?? []).map((id) => `role:${id}`),
    ...(data?.permissionIds ?? []).map((id) => `permission:${id}`),
    ...(data?.routes ?? []).map((path) => `route:${path}`),
  ];
}

function denyKeys(data: Catalog | undefined): string[] {
  return [
    ...(data?.roleExcludeIds ?? []).map((id) => `role:${id}`),
    ...(data?.permissionExcludeIds ?? []).map((id) => `permission:${id}`),
    ...(data?.routeExcludes ?? []).map((path) => `route:${path}`),
  ];
}

function hasCatalog(data: Catalog | undefined): boolean {
  if (!data) return false;
  return namedEntries(data.catalogRoles).length > 0 ||
    namedEntries(data.roles).length > 0 ||
    namedEntries(data.catalogPermissions).length > 0 ||
    namedEntries(data.permissions).length > 0 ||
    routeEntries(data.managedRoutes).length > 0;
}

function firstCatalog(...candidates: unknown[]): Catalog | undefined {
  for (const candidate of candidates) {
    if (
      candidate && typeof candidate === "object" &&
      hasCatalog(candidate as Catalog)
    ) {
      return candidate as Catalog;
    }
  }
  return undefined;
}

/** Parse a children / view JSON body; prefer a payload that actually has a catalog. */
export function catalogFrom(body: unknown, fallback?: Catalog): Catalog {
  if (!body || typeof body !== "object") return fallback ?? {};
  const rec = body as Record<string, unknown>;
  const inner = firstCatalog(rec, rec.data, rec.item);
  return inner ? { ...fallback, ...inner } : (fallback ?? {});
}

/** Build Transfer rows; ignore name-only arrays such as assignment `roles`. */
export function sourceFrom(
  data: Catalog,
  id: string,
  includeRoles: boolean,
  locale: PageLocale = "zh-CN",
): Array<{ key: string; title: string; group: string }> {
  const roles = namedEntries(data.catalogRoles ?? data.roles);
  const permissions = namedEntries(data.catalogPermissions ?? data.permissions);
  return [
    ...(includeRoles
      ? roles.filter((role) => role.id !== id).map((role) => ({
        key: `role:${role.id}`,
        title: role.name,
        group: pageTr(locale, "plugins.rbac.page.groupRole"),
      }))
      : []),
    ...permissions.filter((item) => item.id !== id).map((item) => ({
      key: `permission:${item.id}`,
      title: item.name,
      group: pageTr(locale, "plugins.rbac.page.groupPermission"),
    })),
    ...routeEntries(data.managedRoutes).map((row) => ({
      key: `route:${row.path}`,
      title: row.path,
      group: pageTr(locale, "plugins.rbac.page.groupRoute"),
    })),
  ];
}

function keysOf(list: string[], prefix: string): string[] {
  return list.filter((key) => key.startsWith(prefix)).map((key) =>
    key.slice(prefix.length)
  );
}

function grantPayload(allow: string[], deny: string[]) {
  return {
    roleIds: keysOf(allow, "role:"),
    permissionIds: keysOf(allow, "permission:"),
    routes: keysOf(allow, "route:"),
    roleExcludeIds: keysOf(deny, "role:"),
    permissionExcludeIds: keysOf(deny, "permission:"),
    routeExcludes: keysOf(deny, "route:"),
  };
}

function canWrite(value: boolean | { value: boolean } | undefined): boolean {
  return typeof value === "object" && value ? !!value.value : !!value;
}

const TRANSFER_HEIGHT = 360;

function TransferSkeleton() {
  return (
    <div
      class="flex w-full min-w-0 gap-4"
      data-testid="grant-transfer-skeleton"
      style={{ height: TRANSFER_HEIGHT }}
    >
      <Skeleton class="h-full min-w-0 flex-1 rounded-lg" />
      <Skeleton class="h-full min-w-0 flex-1 rounded-lg" />
    </div>
  );
}

export function GrantTransfer(props: {
  id: string;
  loadUrl: string;
  saveUrl: string;
  canManage?: boolean | { value: boolean };
  includeRoles?: boolean;
  catalog?: Catalog;
  /** Official Skeleton while the children catalog is loading. Assignment stays compact. */
  skeleton?: boolean;
  /** Page locale from the parent page's load data. */
  locale?: PageLocale;
}) {
  const locale = props.locale ?? "zh-CN";
  const t = (key: string) => pageTr(locale, `plugins.rbac.page.${key}`);
  const includeRoles = props.includeRoles !== false;
  const seeded = hasCatalog(props.catalog);
  const loading = createSignal(!seeded);
  const busy = createSignal(false);
  const catalog = createSignal<Catalog>(props.catalog ?? {});
  const allowTarget = createSignal<string[]>(allowKeys(props.catalog));
  const denyTarget = createSignal<string[]>(denyKeys(props.catalog));

  async function load() {
    try {
      const res = await fetch(props.loadUrl, {
        credentials: "same-origin",
        headers: { accept: "application/json" },
      });
      const next = catalogFrom(await res.json(), catalog.value);
      catalog.value = next;
      allowTarget.value = allowKeys(next);
      denyTarget.value = denyKeys(next);
    } finally {
      loading.value = false;
    }
  }

  onMount(() => {
    if (!seeded) void load();
  });

  async function save(nextAllow: string[], nextDeny: string[]) {
    if (!canWrite(props.canManage) || busy.value) return;
    const prevAllow = allowTarget.value;
    const prevDeny = denyTarget.value;
    allowTarget.value = nextAllow;
    denyTarget.value = nextDeny;
    busy.value = true;
    try {
      const res = await fetch(props.saveUrl, {
        method: "POST",
        credentials: "same-origin",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          id: props.id,
          userId: props.id,
          ...grantPayload(nextAllow, nextDeny),
        }),
      });
      const data = await res.json() as { ok?: boolean };
      if (!res.ok || data.ok === false) {
        allowTarget.value = prevAllow;
        denyTarget.value = prevDeny;
      }
    } catch {
      allowTarget.value = prevAllow;
      denyTarget.value = prevDeny;
    } finally {
      busy.value = false;
    }
  }

  function pane(
    kind: "allow" | "deny",
    targetKeys: Signal<string[]>,
  ) {
    const deny = kind === "deny";
    const placeholder = props.skeleton
      ? <TransferSkeleton />
      : <p class="py-6 text-center text-sm opacity-70">{t("loading")}</p>;
    return () =>
      loading.value ? placeholder : (
        <Transfer
          dataSource={sourceFrom(catalog.value, props.id, includeRoles, locale)}
          targetKeys={targetKeys}
          showSearch
          titles={deny
            ? [t("available"), t("excluded")]
            : [t("available"), t("assigned")]}
          searchPlaceholder={deny
            ? [t("searchExcludable"), t("searchExcluded")]
            : [t("searchAssignable"), t("searchAssigned")]}
          disabled={!canWrite(props.canManage) || busy.value}
          listStyle={{ height: TRANSFER_HEIGHT }}
          onChange={(next: string[]) => {
            void save(
              kind === "allow" ? next : allowTarget.value,
              kind === "deny" ? next : denyTarget.value,
            );
          }}
        />
      );
  }

  return (
    <Tabs
      items={[
        {
          key: "allow",
          label: t("assignTab"),
          children: pane("allow", allowTarget),
        },
        {
          key: "deny",
          label: t("excludeTab"),
          children: pane("deny", denyTarget),
        },
      ]}
    />
  );
}

/** Role / permission detail: GET and POST the children API. */
export function ChildrenTransfer(props: {
  api: string;
  id: string;
  canManage?: boolean | { value: boolean };
  includeRoles?: boolean;
  catalog?: Catalog;
  locale?: PageLocale;
}) {
  return (
    <GrantTransfer
      id={props.id}
      loadUrl={`${props.api}?id=${encodeURIComponent(props.id)}`}
      saveUrl={props.api}
      canManage={props.canManage}
      includeRoles={props.includeRoles}
      catalog={props.catalog}
      locale={props.locale}
      skeleton
    />
  );
}

/** Assignment detail: GET /view and POST /update. */
export function AssignTransfer(props: {
  api: string;
  id: string;
  canManage?: boolean | { value: boolean };
  catalog?: Catalog;
  locale?: PageLocale;
}) {
  return (
    <GrantTransfer
      id={props.id}
      loadUrl={`${props.api}/view?id=${encodeURIComponent(props.id)}`}
      saveUrl={`${props.api}/update`}
      canManage={props.canManage}
      catalog={props.catalog}
      locale={props.locale}
    />
  );
}
