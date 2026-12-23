// Callbacks run after the write. A failed refresh must never turn a committed
// transaction into a rejected mutation that the cashier might submit again.
export async function runMutation(apiFunction, params, options = {}, callbacks = {}) {
  async function notify(event, value) {
    for (const handler of [options?.[event], callbacks?.[event]]) {
      if (typeof handler !== 'function') continue;
      try {
        await handler(value, params);
      } catch {
        console.warn('Mutation callback failed', event);
      }
    }
  }

  try {
    // Legacy multi-parameter clients still pass an argument list. New writes
    // pass one named object through unchanged.
    const result = await (Array.isArray(params) ? apiFunction(...params) : apiFunction(params));
    await notify('onSuccess', result);
    return result;
  } catch (error) {
    await notify('onError', error);
    throw error;
  }
}

export function inventoryUpdate(update) {
  return request => {
    if (!request?.id || !request.data || typeof request.data !== 'object') {
      throw new TypeError('Inventory updates require { id, data }');
    }
    return update(request);
  };
}
