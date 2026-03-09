import z from "zod";
import { writeFileSync } from "fs";
import { createTool } from "./tool";

const WriteToolParamsSchema = z.strictObject({
    file_path: z.string(),
    content: z.string(),
});

type WriteToolParams = z.infer<typeof WriteToolParamsSchema>;

export const write = createTool<WriteToolParams>({
    name: "Write",
    description: "Write content to a file",
    parameters: z.toJSONSchema(WriteToolParamsSchema),
    call: ({ file_path, content }) => {
        writeFileSync(file_path, content);
    },
});