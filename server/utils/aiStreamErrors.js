const getAiStreamError = (error) => {
  const status = Number(error.status);
  const errorText = String(error.message || '');
  const causeCode = error.cause?.cause?.code || error.cause?.code;
  const providerError = (status >= 400 && status < 600) ||
    Boolean(causeCode) ||
    /AI response|AI returned|AI did not|APIConnectionError|APIError|fetch failed|groq/i.test(
      `${error.name || ''} ${errorText}`
    );

  if (/Web Page Blocked|Blocked under .*Policy|AI-platform-service/i.test(errorText)) {
    return {
      status: 503,
      message: 'The AI provider is blocked by your network security policy. Ask your network administrator to allow api.groq.com.',
    };
  }
  if (causeCode === 'SELF_SIGNED_CERT_IN_CHAIN') {
    return {
      status: 503,
      message: 'This network’s HTTPS inspection certificate is not trusted by Node.js. Ask your network administrator to configure the approved certificate authority and allow api.groq.com. Certificate validation must remain enabled.',
    };
  }
  if (['ENOTFOUND', 'ECONNRESET', 'ETIMEDOUT', 'ECONNREFUSED'].includes(causeCode)) {
    return {
      status: 503,
      message: 'The AI provider could not be reached from this network. Ask your network administrator to allow outbound HTTPS to api.groq.com.',
    };
  }
  if (/AI response parsing failed|AI returned incomplete|AI did not return a valid/i.test(errorText)) {
    return {
      status: 502,
      message: 'The AI provider returned an incomplete or invalid result. No evaluation was saved; please retry.',
    };
  }
  if (status === 401 || status === 403) {
    return {
      status,
      message: 'The AI provider rejected this request. Check the API key and its model permissions.',
    };
  }
  if (status === 429) {
    return {
      status: 429,
      message: 'The AI provider rate limit was reached. Please wait and retry.',
    };
  }
  if (status === 503) {
    return {
      status,
      message: 'The AI provider is temporarily unavailable. Please retry shortly.',
    };
  }
  if (status === 404) {
    return {
      status,
      message: 'The configured AI model is unavailable for this API key. Check the model ID and account access.',
    };
  }
  if (status === 400 || status === 413) {
    const providerMessage = String(error.error?.message || error.message || '');
    if (/context.{0,30}(length|size|limit)|too many tokens|max(?:imum)? context|request too large/i.test(providerMessage)) {
      return {
        status: 400,
        message: 'The AI provider rejected this chat because its context exceeded the provider limit. Start a new chat or shorten the roadmap and message.',
      };
    }
    return {
      status,
      message: 'The AI provider rejected this chat request. Please retry; if it continues, check the provider’s model and request requirements.',
    };
  }
  if (!providerError) {
    return {
      status: 500,
      message: 'An unexpected server error interrupted this request. Please retry.',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 502,
    message: 'The AI provider could not complete this request. Please retry.',
  };
};

const sendAiStreamError = (res, error, context) => {
  const details = getAiStreamError(error);
  console.error(`${context}: status=${error.status || 'unknown'}, code=${error.code || error.error?.code || error.cause?.cause?.code || error.cause?.code || 'unknown'}`);

  if (res.headersSent) {
    res.write(`event: error\ndata: ${JSON.stringify({ error: true, message: details.message })}\n\n`);
    res.end();
    return;
  }

  res.status(details.status).json({ success: false, message: details.message });
};

const sendAiErrorResponse = (res, error, context) => {
  const details = getAiStreamError(error);
  console.error(`${context}: status=${error.status || 'unknown'}, code=${error.code || error.error?.code || error.cause?.cause?.code || error.cause?.code || 'unknown'}`);
  res.status(details.status).json({ success: false, message: details.message });
};

module.exports = { getAiStreamError, sendAiStreamError, sendAiErrorResponse };
