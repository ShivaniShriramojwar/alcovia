import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { useStudents } from "@/features/students/hooks/useStudents";
import { studentName } from "@/features/students/types/student.types";
import { getApiError } from "@/lib/api/client";
import {
  useArchiveQuestion, useCreateQuestion, useCreateQuestionFlow, usePublishQuestionFlow,
  useQuestionFlow, useQuestionFlowStats, useQuestionFlows, useQuestionResponses,
  useQuestionSession, useQuestions, useSkipQuestion, useStartQuestionSession,
  useSubmitQuestionAnswer, useUpdateQuestionFlow,
} from "../hooks/useQuestions";
import type { Answer, BranchOperator, FlowInput, QuestionInput, QuestionType } from "../types/question.types";

const newFlow = (): FlowInput => ({ flowKey: "", name: "", questions: [], completion: { minimumAnswered: 0 } });
const newQuestion = (): QuestionInput => ({ text: "", type: "yes_no", options: ["Yes", "No"], category: "general", required: true, skippable: false, validation: {} });
const operators: BranchOperator[] = ["EQUALS", "NOT_EQUALS", "CONTAINS", "GREATER_THAN", "GREATER_THAN_OR_EQUAL", "LESS_THAN", "LESS_THAN_OR_EQUAL"];
const normaliseFlow = (draft: FlowInput): FlowInput => {
  const ordered = [...draft.questions].sort((a, b) => a.order - b.order);
  return {
    ...draft,
    name: draft.name.trim(),
    flowKey: draft.flowKey.trim(),
    questions: ordered.map((item, order) => ({ ...item, order, defaultNextQuestionId: ordered[order + 1]?.questionId ?? null })),
  };
};

export function QuestionsPage() {
  const admin = useAuthStore((state) => state.user?.role) === "ADMIN";
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<QuestionInput>(newQuestion);
  const [flowDraft, setFlowDraft] = useState<FlowInput>(newFlow);
  const [flowStatus, setFlowStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const [selectedDraftId, setSelectedDraftId] = useState("");
  const [selectedPublishedId, setSelectedPublishedId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [answer, setAnswer] = useState<Answer>("");
  const [feedback, setFeedback] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const questions = useQuestions({ search, page: 1, limit: 100 });
  const flows = useQuestionFlows({ status: flowStatus, page: 1, limit: 100 });
  const publishedFlows = useQuestionFlows({ status: "PUBLISHED", page: 1, limit: 100 });
  const flowDetail = useQuestionFlow(selectedDraftId);
  const stats = useQuestionFlowStats(selectedPublishedId || selectedDraftId);
  const students = useStudents({ page: 1, limit: 100 });
  const createQuestion = useCreateQuestion();
  const archiveQuestion = useArchiveQuestion();
  const createFlow = useCreateQuestionFlow();
  const updateFlow = useUpdateQuestionFlow(selectedDraftId);
  const publishFlow = usePublishQuestionFlow();
  const startSession = useStartQuestionSession();
  const current = useQuestionSession(sessionId);
  const responses = useQuestionResponses(sessionId);
  const submit = useSubmitQuestionAnswer(sessionId);
  const skip = useSkipQuestion(sessionId);
  const byId = useMemo(() => new Map((questions.data?.items ?? []).map((item) => [item._id, item])), [questions.data?.items]);
  const questionValid = Boolean(draft.text.trim() && draft.category.trim() && (draft.type !== "single_choice" || draft.options.filter((option) => option.trim()).length >= 2));
  const flowValid = Boolean(flowDraft.name.trim() && flowDraft.flowKey.trim() && flowDraft.questions.length);
  const activeSession = current.data?.session ?? { status: "COMPLETED" as const, answers: {} };
  const activeQuestion = current.data?.question;

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (flowDetail.data?.status === "DRAFT") setFlowDraft({ flowKey: flowDetail.data.flowKey, name: flowDetail.data.name, questions: flowDetail.data.questions, completion: flowDetail.data.completion }); }, [flowDetail.data]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setAnswer(""); }, [current.data?.session.currentQuestionId]);

  const execute = async (action: () => Promise<void>, success: string) => {
    setFeedback(null);
    try { await action(); setFeedback({ kind: "success", text: success }); }
    catch (error) { setFeedback({ kind: "error", text: getApiError(error).error.message }); }
  };
  const replaceFlowQuestions = (items: FlowInput["questions"]) => setFlowDraft((value) => normaliseFlow({ ...value, questions: items }));
  const updateBranch = (questionId: string, branchIndex: number, callback: (branch: FlowInput["questions"][number]["branches"][number]) => FlowInput["questions"][number]["branches"][number]) => replaceFlowQuestions(flowDraft.questions.map((item) => item.questionId === questionId ? { ...item, branches: item.branches.map((branch, index) => index === branchIndex ? callback(branch) : branch) } : item));
  const publish = (id: string) => {
    if (!window.confirm("Publish this flow? Published versions cannot be edited.")) return;
    void execute(async () => { await publishFlow.trigger(id); setSelectedDraftId(""); setFlowDraft(newFlow()); setFlowStatus("PUBLISHED"); }, "Flow published.");
  };

  return <div className="mx-auto w-full max-w-screen-xl space-y-6">
    <div><h1 className="text-2xl font-semibold">Adaptive Questions</h1><p className="mt-1 text-sm text-muted-foreground">Create questions, publish deterministic flows, and resume student sessions.</p></div>
    {feedback ? <p role={feedback.kind === "error" ? "alert" : "status"} className={feedback.kind === "error" ? "rounded border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" : "rounded border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700"}>{feedback.text}</p> : null}

    {admin ? <Card><CardHeader><CardTitle>1. Question bank</CardTitle></CardHeader><CardContent className="space-y-4">
      <div className="flex gap-2"><label className="flex-1 text-sm">Search<Input className="mt-1" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search question text" /></label><Button className="mt-6" variant="outline" onClick={() => void questions.mutate()}>Refresh</Button></div>
      {questions.isLoading ? <div className="h-20 animate-pulse rounded bg-muted" /> : questions.error ? <p className="text-destructive">{getApiError(questions.error).error.message}</p> : questions.data?.items.length ? <div className="space-y-2">{questions.data.items.map((question) => <div className="flex items-center justify-between gap-3 rounded border p-3" key={question._id}><div><p className="font-medium">{question.text}</p><p className="text-xs text-muted-foreground">{question.type.replace("_", " ")} · {question.category} · {question.status} · v{question.version}</p></div>{question.status !== "ARCHIVED" ? <Button variant="destructive" size="sm" onClick={() => { if (window.confirm("Archive this question?")) void execute(async () => { await archiveQuestion.trigger(question._id); }, "Question archived."); }}>Archive</Button> : null}</div>)}</div> : <p className="rounded border border-dashed p-4 text-sm text-muted-foreground">No questions found. Create the first one below.</p>}
      <div className="grid gap-3 border-t pt-4 md:grid-cols-2">
        <label className="text-sm">Question text<Input className="mt-1" value={draft.text} onChange={(event) => setDraft((value) => ({ ...value, text: event.target.value }))} placeholder="What would you like to ask?" /></label>
        <label className="text-sm">Category<Input className="mt-1" value={draft.category} onChange={(event) => setDraft((value) => ({ ...value, category: event.target.value }))} placeholder="e.g. onboarding" /></label>
        <label className="text-sm">Answer type<Select value={draft.type} onValueChange={(value) => { const type = value as QuestionType; setDraft((item) => ({ ...item, type, options: type === "yes_no" ? ["Yes", "No"] : type === "single_choice" ? ["", ""] : [] })); }}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="yes_no">Yes / No</SelectItem><SelectItem value="single_choice">Single choice</SelectItem><SelectItem value="text">Text</SelectItem></SelectContent></Select></label>
        <div className="flex items-end gap-5 pb-2"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.required} onChange={(event) => setDraft((value) => ({ ...value, required: event.target.checked }))} />Required</label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.skippable} onChange={(event) => setDraft((value) => ({ ...value, skippable: event.target.checked }))} />Allow skipping</label></div>
      </div>
      {draft.type === "single_choice" ? <fieldset className="space-y-2"><legend className="text-sm font-medium">Answer options</legend>{draft.options.map((option, index) => <div className="flex gap-2" key={index}><Input aria-label={`Option ${index + 1}`} value={option} onChange={(event) => setDraft((value) => ({ ...value, options: value.options.map((item, itemIndex) => itemIndex === index ? event.target.value : item) }))} placeholder={`Option ${index + 1}`} /><Button variant="ghost" disabled={draft.options.length <= 2} onClick={() => setDraft((value) => ({ ...value, options: value.options.filter((_, itemIndex) => itemIndex !== index) }))}>Remove</Button></div>)}<Button size="sm" variant="outline" onClick={() => setDraft((value) => ({ ...value, options: [...value.options, ""] }))}>Add option</Button>{draft.options.filter((option) => option.trim()).length < 2 ? <p className="text-sm text-destructive">Enter at least two non-empty options.</p> : null}</fieldset> : null}
      <Button disabled={!questionValid || createQuestion.isMutating} onClick={() => void execute(async () => { await createQuestion.trigger({ ...draft, text: draft.text.trim(), category: draft.category.trim(), options: draft.type === "single_choice" ? draft.options.map((item) => item.trim()).filter(Boolean) : draft.type === "yes_no" ? ["Yes", "No"] : [] }); setDraft(newQuestion()); }, "Question created.")}>Create question</Button>
    </CardContent></Card> : null}

    {admin ? <Card><CardHeader><CardTitle>2. Flow builder</CardTitle></CardHeader><CardContent className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2"><label className="text-sm">Flow name<Input className="mt-1" value={flowDraft.name} onChange={(event) => setFlowDraft((value) => ({ ...value, name: event.target.value }))} placeholder="Student onboarding" /></label><label className="text-sm">Unique flow key<Input className="mt-1" value={flowDraft.flowKey} onChange={(event) => setFlowDraft((value) => ({ ...value, flowKey: event.target.value }))} placeholder="student-onboarding" /></label></div>
      <p className="text-xs text-muted-foreground">Order defines the normal next question. Matching branch rules override that path; the server validates the graph before publishing.</p>
      {flowDraft.questions.length ? <div className="space-y-2">{flowDraft.questions.map((item, index) => <div className="flex items-center gap-2 rounded border p-2" key={item.questionId}><span className="w-6 text-xs text-muted-foreground">{index + 1}</span><span className="flex-1 text-sm">{byId.get(item.questionId)?.text ?? item.questionId}</span><Button size="sm" variant="outline" aria-label="Move up" disabled={index === 0} onClick={() => { const items = [...flowDraft.questions]; [items[index - 1], items[index]] = [items[index], items[index - 1]]; replaceFlowQuestions(items); }}>↑</Button><Button size="sm" variant="outline" aria-label="Move down" disabled={index === flowDraft.questions.length - 1} onClick={() => { const items = [...flowDraft.questions]; [items[index + 1], items[index]] = [items[index], items[index + 1]]; replaceFlowQuestions(items); }}>↓</Button><Button size="sm" variant="ghost" onClick={() => replaceFlowQuestions(flowDraft.questions.filter((entry) => entry.questionId !== item.questionId))}>Remove</Button></div>)}</div> : <p className="rounded border border-dashed p-4 text-sm text-muted-foreground">Add at least one active question.</p>}
      <div><p className="mb-2 text-sm font-medium">Available questions</p><div className="flex flex-wrap gap-2">{(questions.data?.items ?? []).filter((item) => item.status !== "ARCHIVED" && !flowDraft.questions.some((entry) => entry.questionId === item._id)).map((item) => <Button key={item._id} size="sm" variant="outline" onClick={() => replaceFlowQuestions([...flowDraft.questions, { questionId: item._id, order: flowDraft.questions.length, branches: [], defaultNextQuestionId: null }])}>Add: {item.text.slice(0, 35)}</Button>)}</div></div>
      {flowDraft.questions.length ? <div className="space-y-3 border-t pt-4"><h3 className="font-medium">Branch rules</h3>{flowDraft.questions.map((item) => <div className="rounded border p-3" key={item.questionId}><p className="text-sm font-medium">{byId.get(item.questionId)?.text ?? item.questionId}</p>{item.branches.map((branch, branchIndex) => <div className="mt-3 space-y-2 border-t pt-3" key={branchIndex}>
        <div className="flex flex-wrap gap-2"><Select value={branch.logic} onValueChange={(logic) => updateBranch(item.questionId, branchIndex, (rule) => ({ ...rule, logic: logic as "AND" | "OR" }))}><SelectTrigger className="w-28" aria-label="Branch logic"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="AND">Match all</SelectItem><SelectItem value="OR">Match any</SelectItem></SelectContent></Select><Select value={branch.nextQuestionId ?? "END"} onValueChange={(target) => updateBranch(item.questionId, branchIndex, (rule) => ({ ...rule, nextQuestionId: target === "END" ? null : target }))}><SelectTrigger className="min-w-56" aria-label="Branch target"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="END">Complete flow</SelectItem>{flowDraft.questions.filter((entry) => entry.questionId !== item.questionId).map((entry) => <SelectItem key={entry.questionId} value={entry.questionId}>Go to: {byId.get(entry.questionId)?.text ?? entry.questionId}</SelectItem>)}</SelectContent></Select><Button size="sm" variant="ghost" onClick={() => replaceFlowQuestions(flowDraft.questions.map((entry) => entry.questionId === item.questionId ? { ...entry, branches: entry.branches.filter((_, index) => index !== branchIndex) } : entry))}>Remove rule</Button></div>
        {branch.conditions.map((condition, conditionIndex) => <div className="grid gap-2 md:grid-cols-[1fr_1fr_1fr_auto]" key={conditionIndex}><Select value={condition.questionId} onValueChange={(questionId) => updateBranch(item.questionId, branchIndex, (rule) => ({ ...rule, conditions: rule.conditions.map((value, index) => index === conditionIndex ? { ...value, questionId: questionId ?? item.questionId } : value) }))}><SelectTrigger aria-label="Condition question"><SelectValue /></SelectTrigger><SelectContent>{flowDraft.questions.map((entry) => <SelectItem key={entry.questionId} value={entry.questionId}>{byId.get(entry.questionId)?.text ?? entry.questionId}</SelectItem>)}</SelectContent></Select><Select value={condition.operator} onValueChange={(operator) => updateBranch(item.questionId, branchIndex, (rule) => ({ ...rule, conditions: rule.conditions.map((value, index) => index === conditionIndex ? { ...value, operator: operator as BranchOperator } : value) }))}><SelectTrigger aria-label="Condition operator"><SelectValue /></SelectTrigger><SelectContent>{operators.map((operator) => <SelectItem key={operator} value={operator}>{operator.replaceAll("_", " ").toLowerCase()}</SelectItem>)}</SelectContent></Select><Input aria-label="Comparison value" value={String(condition.value)} onChange={(event) => updateBranch(item.questionId, branchIndex, (rule) => ({ ...rule, conditions: rule.conditions.map((value, index) => index === conditionIndex ? { ...value, value: event.target.value } : value) }))} placeholder="Comparison value" /><Button size="sm" variant="ghost" disabled={branch.conditions.length === 1} onClick={() => updateBranch(item.questionId, branchIndex, (rule) => ({ ...rule, conditions: rule.conditions.filter((_, index) => index !== conditionIndex) }))}>Remove</Button></div>)}
        <Button size="sm" variant="outline" onClick={() => updateBranch(item.questionId, branchIndex, (rule) => ({ ...rule, conditions: [...rule.conditions, { questionId: item.questionId, operator: "EQUALS", value: "" }] }))}>Add condition</Button>
      </div>)}<Button className="mt-2" size="sm" variant="outline" onClick={() => replaceFlowQuestions(flowDraft.questions.map((entry) => entry.questionId === item.questionId ? { ...entry, branches: [...entry.branches, { logic: "AND", conditions: [{ questionId: item.questionId, operator: "EQUALS", value: "" }], nextQuestionId: null }] } : entry))}>Add branch rule</Button></div>)}</div> : null}
      <div className="flex flex-wrap gap-2"><Button disabled={!flowValid || createFlow.isMutating || Boolean(selectedDraftId)} onClick={() => void execute(async () => { const created = await createFlow.trigger(normaliseFlow(flowDraft)); setSelectedDraftId(created._id); }, "Draft flow created.")}>Create draft flow</Button><Button variant="outline" disabled={!flowValid || !selectedDraftId || flowDetail.data?.status !== "DRAFT" || updateFlow.isMutating} onClick={() => void execute(async () => { await updateFlow.trigger(normaliseFlow(flowDraft)); }, "Draft changes saved.")}>Save draft changes</Button><Button variant="ghost" onClick={() => { setSelectedDraftId(""); setFlowDraft(newFlow()); }}>New blank draft</Button></div>
      {!flowValid ? <p className="text-sm text-muted-foreground">Enter a name, unique key, and at least one question to continue.</p> : null}
    </CardContent></Card> : null}

    <Card><CardHeader><CardTitle>3. Flow management</CardTitle></CardHeader><CardContent className="space-y-3">
      <div className="flex gap-2"><Select value={flowStatus} onValueChange={(value) => setFlowStatus(value as "DRAFT" | "PUBLISHED")}><SelectTrigger className="w-48"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="DRAFT">Draft flows</SelectItem><SelectItem value="PUBLISHED">Published flows</SelectItem></SelectContent></Select><Button variant="outline" onClick={() => void flows.mutate()}>Refresh</Button></div>
      {flows.isLoading ? <div className="h-20 animate-pulse rounded bg-muted" /> : flows.error ? <p className="text-destructive">{getApiError(flows.error).error.message}</p> : flows.data?.items.length ? <div className="space-y-2">{flows.data.items.map((flow) => <div className="flex items-center gap-3 rounded border p-3" key={flow._id}><button className="flex-1 text-left" onClick={() => flow.status === "DRAFT" ? setSelectedDraftId(flow._id) : setSelectedPublishedId(flow._id)}><b>{flow.name}</b><p className="text-xs text-muted-foreground">{flow.flowKey} · v{flow.version} · {flow.questions.length} questions · {flow.status}</p><p className="text-xs text-muted-foreground">Updated {new Date(flow.updatedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</p></button>{admin && flow.status === "DRAFT" ? <Button size="sm" onClick={() => publish(flow._id)}>Publish</Button> : null}</div>)}</div> : <p className="rounded border border-dashed p-4 text-sm text-muted-foreground">No {flowStatus.toLowerCase()} flows found.</p>}
      {stats.data ? <p className="text-sm">Selected flow: {String(stats.data.started ?? 0)} started · {String(stats.data.completed ?? 0)} completed · {Number(stats.data.started ?? 0) - Number(stats.data.completed ?? 0)} incomplete</p> : null}
    </CardContent></Card>

    <Card><CardHeader><CardTitle>4. Start or resume a session</CardTitle></CardHeader><CardContent className="grid gap-3 md:grid-cols-3">
      <label className="text-sm">Student<Select value={studentId} onValueChange={(value) => setStudentId(value ?? "")}><SelectTrigger className="mt-1"><SelectValue placeholder="Select student" /></SelectTrigger><SelectContent>{(students.data?.students ?? []).map((student) => <SelectItem key={student._id} value={student._id}>{studentName(student)}</SelectItem>)}</SelectContent></Select></label>
      <label className="text-sm">Published flow<Select value={selectedPublishedId} onValueChange={(value) => setSelectedPublishedId(value ?? "")}><SelectTrigger className="mt-1"><SelectValue placeholder="Select published flow" /></SelectTrigger><SelectContent>{(publishedFlows.data?.items ?? []).map((flow) => <SelectItem key={flow._id} value={flow._id}>{flow.name} · v{flow.version}</SelectItem>)}</SelectContent></Select></label>
      <Button className="mt-6" disabled={!studentId || !selectedPublishedId || startSession.isMutating} onClick={() => void execute(async () => { const flow = publishedFlows.data?.items.find((item) => item._id === selectedPublishedId); if (!flow) return; const session = await startSession.trigger({ studentId, flowKey: flow.flowKey }); setSessionId(session._id); }, "Session ready. Existing in-progress work is resumed automatically.")}>Start or resume</Button>
    </CardContent></Card>

    <Card><CardHeader><CardTitle>Student question session</CardTitle></CardHeader><CardContent className="space-y-4">
      {!sessionId ? <p className="rounded border border-dashed p-4 text-sm text-muted-foreground">Choose a student and published flow to begin.</p> : current.isLoading ? <div className="h-20 animate-pulse rounded bg-muted" /> : current.error ? <p className="text-destructive">{getApiError(current.error).error.message}</p> : activeSession?.status === "COMPLETED" || !activeQuestion ? <div><p className="font-medium">Question flow completed.</p><p className="text-xs text-muted-foreground">Session {sessionId}</p></div> : <div className="space-y-3"><p className="text-xs text-muted-foreground">Session {sessionId} · {Object.keys(activeSession.answers).length} answered</p><p className="text-lg font-medium">{activeQuestion.text}</p>{activeQuestion.type === "yes_no" ? <div className="flex gap-2"><Button variant={answer === "Yes" ? "default" : "outline"} onClick={() => setAnswer("Yes")}>Yes</Button><Button variant={answer === "No" ? "default" : "outline"} onClick={() => setAnswer("No")}>No</Button></div> : activeQuestion.type === "single_choice" ? <Select value={typeof answer === "string" ? answer : ""} onValueChange={(value) => setAnswer(value ?? "")}><SelectTrigger><SelectValue placeholder="Choose an answer" /></SelectTrigger><SelectContent>{activeQuestion.options.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}</SelectContent></Select> : <Input value={typeof answer === "string" ? answer : ""} onChange={(event) => setAnswer(event.target.value)} placeholder="Enter your answer" />}<div className="flex gap-2">{activeQuestion.skippable ? <Button variant="ghost" disabled={skip.isMutating} onClick={() => void execute(async () => { await skip.trigger(); }, "Question skipped.")}>Skip</Button> : null}<Button disabled={answer === "" || submit.isMutating} onClick={() => void execute(async () => { await submit.trigger(answer); }, "Answer saved.")}>Submit answer</Button></div><p className="text-xs text-muted-foreground">The server validates the answer and calculates the next question.</p></div>}
    </CardContent></Card>

    {sessionId ? <Card><CardHeader><CardTitle>Response history</CardTitle></CardHeader><CardContent>{responses.isLoading ? <div className="h-16 animate-pulse rounded bg-muted" /> : responses.error ? <p className="text-destructive">{getApiError(responses.error).error.message}</p> : responses.data?.length ? <div className="space-y-2">{responses.data.map((response) => <div className="rounded border p-2 text-sm" key={response._id}><p>{byId.get(response.questionId)?.text ?? response.questionId} · Answer: {String(response.answer)}</p><p className="text-xs text-muted-foreground">Question v{response.questionVersion} · {new Date(response.submittedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</p></div>)}</div> : <p className="text-muted-foreground">No responses submitted yet.</p>}</CardContent></Card> : null}
  </div>;
}
