import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';

export interface BedrockInvoker { converse(input: { modelId: string; message: string }): Promise<string>; }

export class AwsBedrockInvoker implements BedrockInvoker {
  constructor(private readonly client = new BedrockRuntimeClient({})) {}
  async converse(input: { modelId: string; message: string }): Promise<string> {
    const response = await this.client.send(new ConverseCommand({ modelId: input.modelId, messages: [{ role: 'user', content: [{ text: input.message }] }] }));
    return response.output?.message?.content?.map((part) => 'text' in part ? part.text : '').join('') ?? '';
  }
}
