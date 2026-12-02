export const readAIStream = async (response, onToken) => {
  if (!response.body) throw new Error('The AI service returned no response. Please retry.');

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let reply = '';
  let receivedDone = false;

  const processFrame = (frame) => {
    let eventName = 'message';
    const data = [];
    for (const line of frame.split(/\r?\n/)) {
      if (line.startsWith('event:')) eventName = line.slice(6).trim();
      if (line.startsWith('data:')) data.push(line.slice(5).trimStart());
    }
    if (!data.length) return;

    const payloadText = data.join('\n');
    if (payloadText === '[DONE]') {
      receivedDone = true;
      return;
    }
    if (payloadText === '[ERROR]') {
      throw new Error('The AI service interrupted its response. Please retry.');
    }

    let payload;
    try {
      payload = JSON.parse(payloadText);
    } catch {
      throw new Error('The AI service returned an invalid response. Please retry.');
    }
    if (eventName === 'error' || payload.error) {
      throw new Error(payload.message || 'The AI service interrupted its response. Please retry.');
    }
    if (typeof payload.token === 'string') {
      reply += payload.token;
      onToken(payload.token);
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop() || '';
      for (const frame of frames) processFrame(frame);
      if (done) break;
    }
    if (buffer.trim()) processFrame(buffer);
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  }

  if (!receivedDone || !reply.trim()) {
    throw new Error('The AI service returned an incomplete response. Please retry.');
  }
  return reply;
};
