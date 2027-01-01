import { TIERS } from "./model.js";

// Probe the exact primary selected in the draft. Going through the gateway
// could silently succeed on a fallback, hiding a broken primary.
export async function probeTier(llm, route, body, signal = AbortSignal.timeout(30000)) {
	const provider = typeof body?.provider === "string" ? body.provider.trim() : "";
	const model = typeof body?.model === "string" ? body.model.trim() : "";
	if (!TIERS.includes(body?.tier) || !provider || !model || provider === route) {
		throw new Error("请选择有效的上游提供商和模型");
	}
	const stream = llm.stream({
		provider, model, signal,
		...(typeof body.reasoningEffort === "string" && body.reasoningEffort ? { reasoningEffort: body.reasoningEffort } : {}),
		messages: [{ role: "user", content: [{ type: "text", text: "Reply with OK." }] }],
		maxTokens: 64,
	});
	let received = false;
	for await (const chunk of stream) {
		signal.throwIfAborted();
		if (chunk.type === "text-delta" && chunk.text?.trim()) received = true;
		if (chunk.type !== "finish") continue;
		const reason = chunk.reason;
		if (reason?.kind === "error") throw new Error(reason.failure?.message || "上游调用失败");
		if (reason?.kind === "aborted") throw new Error("请求已中止或超时");
		if (received) return;
		throw new Error("未收到文本回复");
	}
	throw new Error("上游响应中断");
}
