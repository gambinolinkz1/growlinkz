import { inngest } from "@/inngest/client";

export const helloWorld = inngest.createFunction(
  {
    id: "hello-world",
    triggers: [{ event: "test/hello.world" }],
  },
  async ({ event, step }) => {
    return step.run("hello", async () => ({
      message: `Hello, ${event.data.name ?? "Growlinkz"}!`,
    }));
  },
);
