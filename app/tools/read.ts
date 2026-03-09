import z from "zod";
import {readFileSync} from "fs";
import {createTool} from "./tool";

const ReadToolParamsSchema = z.strictObject({
    file_path: z.string(),
});

type ReadToolParams = z.infer<typeof ReadToolParamsSchema>;

export const read = createTool<ReadToolParams, string>({
    name: "Read",
    description: "Read and return the contents of a file",
    parameters: z.toJSONSchema(ReadToolParamsSchema),
    call: ({ file_path }) => {
        return readFileSync(file_path).toString();
    },
});