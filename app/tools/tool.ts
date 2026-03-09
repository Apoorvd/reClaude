import type { ChatCompletionTool, FunctionDefinition } from "openai/resources";
import type z from "zod";

export type Tool<TParams = void, TResult = void> = {
    definition: Omit<FunctionDefinition, "parameters"> & {
        parameters: z.core.ZodStandardJSONSchemaPayload<z.infer<TParams>>;
    };
    call(params: TParams): TResult;
}

export function getToolsDefinitions(tools: Tool<unknown, unknown>[]): ChatCompletionTool[] {
    return tools.map(t => ({
        type: "function",
        function: t.definition,
    }));
}

type CreateToolParams<TParams = void, TResult = void> = FunctionDefinition & {
    parameters: z.core.ZodStandardJSONSchemaPayload<z.infer<TParams>>;
    call(params: TParams): TResult;
}

export function createTool<TParams = void, TResult = void>({
                                                               call,
                                                               ...definition
                                                           }: CreateToolParams<TParams, TResult>) {
    return {
        call,
        definition,
    };
}