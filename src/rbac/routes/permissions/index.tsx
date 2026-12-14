import type { JSXRenderable } from "@dreamer/view";
/**
 * 权限列表 DataPanel。插件自动挂载。
 */
import {
  type Column,
  DataPanel,
  Descriptions,
  type Row,
} from "@dreamer/ui-view";
import { ChildrenTransfer } from "../children-transfer.tsx";
import { resolveRbacApi } from "../api-path.ts";
import type { RbacPanelProps } from "../types.ts";
import { listPanelProps, type RbacListPageData } from "../list-props.ts";
import { useCanManage } from "../use-can-manage.ts";
import type { ServiceContainer } from "@dreamer/service";
import { getRbacService } from "../../service/runtime.ts";
import { listPermissionRows } from "../../catalog-rows.ts";
import {
  listQueryFrom,
  type ListQuerySource,
  paginateItems,
} from "../../list-query.ts";
import { metadataLocale, pageLocaleFrom, pageTr } from "../page-i18n.ts";
import { getPluginsLocale } from "../../../i18n.ts";

/** Route metadata used to generate <title> / <meta>. */
export function metadata(ctx?: unknown) {
  const locale = metadataLocale(ctx);
  return {
    title: pageTr(locale, "plugins.rbac.page.permissionsTitle"),
    description: pageTr(locale, "plugins.rbac.page.permissionsTitle"),
  };
}

type PermRow = {
  id: string;
  name: string;
  description?: string;
  source?: string;
};

function asPerm(row: unknown): PermRow {
  return row as PermRow;
}

export default function PermissionsPage(
  props: RbacPanelProps & { data?: RbacListPageData } = {},
): JSXRenderable {
  const canManage = useCanManage(props);
  const locale = pageLocaleFrom(props.data);
  const t = (key: string, params?: Record<string, string | number>) =>
    pageTr(locale, `plugins.rbac.page.${key}`, params);
  const columns: Column[] = [
    { type: "selection" },
    { type: "index" },
    { prop: "name", label: t("name"), align: "left", headerAlign: "center" },
    {
      prop: "description",
      label: t("description"),
      formatter: (row) => asPerm(row).description || "—",
    },
    {
      type: "actions",
      actions: {
        view: true,
        edit: { show: () => canManage.value },
        remove: { show: () => canManage.value },
      },
    },
  ];
  return (
    <DataPanel
      title={t("permissionsTitle")}
      panelKey="rbac-permissions"
      baseRoute={props.baseRoute ?? "/api"}
      apiMode={props.apiMode === "restful" ? "restful" : "action"}
      apiCredentials="same-origin"
      rowKey="id"
      columns={columns}
      search={{
        props: [{
          prop: "q",
          label: t("name"),
          placeholder: t("nameOrDescription"),
        }],
      }}
      form={{
        props: [
          {
            prop: "name",
            label: t("name"),
            required: true,
            rules: [{
              required: true,
              message: pageTr(locale, "plugins.rbac.nameRequired"),
            }],
          },
          {
            prop: "description",
            label: t("description"),
            type: "textarea" as const,
          },
        ],
      }}
      {...({ openViewAfterCreate: true } as object)}
      view={{
        modal: { fullscreenable: true },
        title: (row: Row) =>
          t("permissionViewTitle", { name: String(row.name ?? "") }),
        actions: {
          edit: { show: () => canManage.value },
          remove: false,
          close: true,
        },
        render: (ctx: { row: Row }) => {
          const row = asPerm(ctx.row);
          return (
            <div class="space-y-4">
              <Descriptions
                bordered
                column={1}
                size="sm"
                rows={[
                  { label: t("name"), children: row.name },
                  { label: t("description"), children: row.description || "—" },
                ]}
              />
              {row.id
                ? (
                  <ChildrenTransfer
                    api={`${
                      resolveRbacApi(props.baseRoute)
                    }/permissions/children`}
                    id={row.id}
                    canManage={canManage}
                    catalog={ctx.row}
                    includeRoles={false}
                    locale={locale}
                  />
                )
                : null}
            </div>
          );
        },
      }}
      locale={locale}
      autoActions={false}
      toolbar={{
        create: { show: () => canManage.value },
        search: true,
        refresh: true,
        export: true,
        fullscreen: true,
        copy: true,
        print: false,
        import: false,
        columns: false,
        density: false,
      }}
      batchBar={{
        remove: { show: () => canManage.value },
      }}
      class={props.class}
      {...listPanelProps(props.data)}
    />
  );
}

export async function load(
  ctx: ListQuerySource & { container: ServiceContainer },
) {
  const page = paginateItems(
    await listPermissionRows(getRbacService(ctx.container)),
    listQueryFrom(ctx),
    (item) => [item.name, item.description ?? ""],
  );
  return { ...page, locale: getPluginsLocale() };
}
