import {
  useActionMutation,
  useActionQuery,
} from "@agent-native/core/client/hooks";
import { AgentToggleButton } from "@agent-native/toolkit/app/chat";
import {
  IconArchive,
  IconArrowBackUp,
  IconCheck,
  IconCirclePlus,
  IconClock,
  IconRobot,
  IconScale,
  IconTrash,
} from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type { Decision, DecisionStatus } from "../../../shared/decision.js";

const STATUS_META: Record<
  DecisionStatus,
  { label: string; className: string; dotClassName: string }
> = {
  open: {
    label: "待决定",
    className: "border-amber-200 bg-amber-50 text-amber-800",
    dotClassName: "bg-amber-500",
  },
  decided: {
    label: "已决定",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
    dotClassName: "bg-emerald-500",
  },
  archived: {
    label: "已归档",
    className: "border-zinc-200 bg-zinc-100 text-zinc-600",
    dotClassName: "bg-zinc-400",
  },
};

const FILTERS: Array<{ value: DecisionStatus | "all"; label: string }> = [
  { value: "all", label: "全部" },
  { value: "open", label: "待决定" },
  { value: "decided", label: "已决定" },
  { value: "archived", label: "已归档" },
];

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("zh-CN", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export default function HomePage() {
  const queryClient = useQueryClient();
  const query = useActionQuery<{ decisions: Decision[] }>("list-decisions", {});
  const createDecision = useActionMutation<
    { decision: Decision },
    { title: string; context: string; chosenOption: string }
  >("create-decision");
  const updateDecision = useActionMutation<
    { decision: Decision },
    {
      id: string;
      status?: DecisionStatus;
      chosenOption?: string;
    }
  >("update-decision");
  const deleteDecision = useActionMutation<
    { ok: true; id: string },
    { id: string }
  >("delete-decision");

  const [filter, setFilter] = useState<DecisionStatus | "all">("all");
  const [title, setTitle] = useState("");
  const [context, setContext] = useState("");
  const [chosenOption, setChosenOption] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const allDecisions = query.data?.decisions ?? [];
  const visibleDecisions =
    filter === "all"
      ? allDecisions
      : allDecisions.filter((decision) => decision.status === filter);

  const counts = {
    open: allDecisions.filter((decision) => decision.status === "open").length,
    decided: allDecisions.filter((decision) => decision.status === "decided")
      .length,
    archived: allDecisions.filter((decision) => decision.status === "archived")
      .length,
  };

  async function refreshDecisions() {
    await queryClient.invalidateQueries({ queryKey: ["action"] });
  }

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError("请先填写决策标题。");
      return;
    }

    setFormError(null);
    try {
      await createDecision.mutateAsync({
        title: cleanTitle,
        context: context.trim(),
        chosenOption: chosenOption.trim(),
      });
      setTitle("");
      setContext("");
      setChosenOption("");
      await refreshDecisions();
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "创建失败，请稍后重试。",
      );
    }
  }

  async function handleStatusChange(
    decision: Decision,
    status: DecisionStatus,
  ) {
    setBusyId(decision.id);
    try {
      let nextChosenOption = decision.chosenOption;
      if (status === "decided") {
        const answer = window.prompt(
          "记录最终选择：",
          decision.chosenOption || "",
        );
        if (answer === null) return;
        nextChosenOption = answer.trim();
        if (!nextChosenOption) {
          setFormError("请填写最终选择，或改用“归档”。");
          return;
        }
      }

      await updateDecision.mutateAsync({
        id: decision.id,
        status,
        ...(status === "decided" ? { chosenOption: nextChosenOption } : {}),
      });
      setFormError(null);
      await refreshDecisions();
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "更新失败，请稍后重试。",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(decision: Decision) {
    if (!window.confirm(`确认永久删除“${decision.title}”吗？`)) return;
    setBusyId(decision.id);
    try {
      await deleteDecision.mutateAsync({ id: decision.id });
      setFormError(null);
      await refreshDecisions();
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "删除失败，请稍后重试。",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto flex min-h-full w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <header className="flex flex-col gap-5 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
            <IconScale className="size-4" />
            Agent-Native Workspace
          </div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Decision Log
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
            人类和 Agent 共用同一套 Action、同一份 SQL 数据与同一份页面上下文。
          </p>
        </div>
        <div className="flex items-center gap-2">
          <AgentToggleButton />
        </div>
      </header>

      <section
        aria-label="决策统计"
        className="grid grid-cols-3 divide-x divide-border border-y border-border py-5"
      >
        <div className="pr-4">
          <p className="text-xs text-muted-foreground">待决定</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {counts.open}
          </p>
        </div>
        <div className="px-4">
          <p className="text-xs text-muted-foreground">已决定</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {counts.decided}
          </p>
        </div>
        <div className="pl-4">
          <p className="text-xs text-muted-foreground">已归档</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {counts.archived}
          </p>
        </div>
      </section>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.5fr)]">
        <section className="rounded-lg border border-border bg-card p-5 text-card-foreground">
          <div className="mb-5 flex items-center gap-2">
            <IconCirclePlus className="size-5 text-muted-foreground" />
            <div>
              <h2 className="text-base font-semibold">记录一个决策</h2>
              <p className="text-xs text-muted-foreground">
                也可以直接在右侧 Agent 对话中创建。
              </p>
            </div>
          </div>

          <form
            className="space-y-4"
            onSubmit={(event) => void handleCreate(event)}
          >
            <div className="space-y-1.5">
              <Label htmlFor="decision-title">决策标题</Label>
              <Input
                id="decision-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="例如：选择本地数据库方案"
                maxLength={160}
                autoComplete="off"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="decision-context">背景与约束</Label>
              <textarea
                id="decision-context"
                value={context}
                onChange={(event) => setContext(event.target.value)}
                placeholder="记录问题、候选方案、权衡条件……"
                maxLength={4000}
                rows={6}
                className="flex min-h-28 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="decision-option">当前倾向（可选）</Label>
              <Input
                id="decision-option"
                value={chosenOption}
                onChange={(event) => setChosenOption(event.target.value)}
                placeholder="尚未确定可以留空"
                maxLength={300}
                autoComplete="off"
              />
            </div>

            {formError ? (
              <p
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
              >
                {formError}
              </p>
            ) : null}

            <Button
              type="submit"
              className="w-full"
              disabled={createDecision.isPending}
            >
              <IconCirclePlus className="size-4" />
              {createDecision.isPending ? "正在保存…" : "加入决策日志"}
            </Button>
          </form>

          <div className="mt-5 border-t border-border pt-4">
            <div className="flex items-start gap-2 text-xs leading-5 text-muted-foreground">
              <IconRobot className="mt-0.5 size-4 shrink-0" />
              <p>
                试试告诉
                Agent：“把当前决策标记为已决定”，或让它汇总所有待决定事项。
              </p>
            </div>
          </div>
        </section>

        <section aria-label="决策列表" className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">最近记录</h2>
              <p className="text-xs text-muted-foreground">
                每次修改都会同步回同一张表，Agent 与页面立即看到最新结果。
              </p>
            </div>
            <div
              className="flex items-center rounded-lg border border-border bg-muted/40 p-1"
              role="tablist"
              aria-label="按状态筛选"
            >
              {FILTERS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={filter === item.value}
                  onClick={() => setFilter(item.value)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    filter === item.value
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {query.isPending ? (
            <div className="space-y-3" aria-label="正在加载决策">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="h-28 animate-pulse rounded-lg border border-border bg-muted/30"
                />
              ))}
            </div>
          ) : query.error ? (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive"
            >
              {query.error instanceof Error
                ? query.error.message
                : "加载决策日志失败。"}
            </div>
          ) : visibleDecisions.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border px-6 py-14 text-center">
              <IconClock className="mx-auto size-7 text-muted-foreground" />
              <p className="mt-3 text-sm font-medium">这里还没有决策记录</p>
              <p className="mt-1 text-sm text-muted-foreground">
                在左侧表单创建，或让 Agent 帮你记录第一个决定。
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleDecisions.map((decision) => {
                const status = STATUS_META[decision.status];
                const busy = busyId === decision.id;
                return (
                  <article
                    key={decision.id}
                    className="rounded-lg border border-border bg-background p-4 transition-colors hover:border-foreground/20"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="break-words text-sm font-semibold sm:text-base">
                            {decision.title}
                          </h3>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${status.className}`}
                          >
                            <span
                              className={`size-1.5 rounded-full ${status.dotClassName}`}
                            />
                            {status.label}
                          </span>
                        </div>
                        {decision.context ? (
                          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-muted-foreground">
                            {decision.context}
                          </p>
                        ) : null}
                        {decision.chosenOption ? (
                          <div className="mt-3 border-l-2 border-foreground/20 pl-3">
                            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                              当前选择
                            </p>
                            <p className="mt-1 break-words text-sm font-medium">
                              {decision.chosenOption}
                            </p>
                          </div>
                        ) : null}
                        <p className="mt-3 text-[11px] text-muted-foreground">
                          更新于 {formatDate(decision.updatedAt)}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        {decision.status === "open" ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() =>
                              void handleStatusChange(decision, "decided")
                            }
                          >
                            <IconCheck className="size-4" />
                            决定
                          </Button>
                        ) : null}
                        {decision.status === "decided" ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() =>
                              void handleStatusChange(decision, "open")
                            }
                          >
                            <IconArrowBackUp className="size-4" />
                            重开
                          </Button>
                        ) : null}
                        {decision.status !== "archived" ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={busy}
                            title="归档"
                            aria-label={`归档 ${decision.title}`}
                            onClick={() =>
                              void handleStatusChange(decision, "archived")
                            }
                          >
                            <IconArchive className="size-4" />
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={busy}
                          title="删除"
                          aria-label={`删除 ${decision.title}`}
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => void handleDelete(decision)}
                        >
                          <IconTrash className="size-4" />
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
