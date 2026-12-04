/**
 * Mock do SDK Base44 para testes unitários de funções backend.
 *
 * O vitest.config.js aliasa `npm:@base44/sdk@*` para este arquivo,
 * permitindo que os handlers sejam testados sem o runtime do Base44.
 *
 * Uso: importe `__mockState` no teste e configure antes de chamar o handler.
 */

export const __mockState = {
  // Autenticação
  user: null,            // { id, role, full_name, email } ou null
  authThrows: false,     // se true, auth.me() lança exceção (simula não autenticado)

  // Entidades: { EntityName: { get, filterFn, create, update, delete, count } }
  entities: {},

  // Conectores: { googlecalendar: { accessToken } }
  connectors: {},
  functions: {},
  files: { uploadPrivateFile: null, resolveSignedUrl: null },
};

export function createClientFromRequest(_req) {
  const integrations = {
    Core: {
      CreateFileSignedUrl: async ({ file_uri }) => {
        const resolver = __mockState.files.resolveSignedUrl;
        if (!resolver) throw new Error("File storage mock not configured");
        return resolver(file_uri);
      },
      UploadPrivateFile: async ({ file }) => {
        const uploader = __mockState.files.uploadPrivateFile;
        if (!uploader) throw new Error("Private file upload mock not configured");
        return uploader(file);
      },
    },
  };
  return {
    integrations,
    auth: {
      me: async () => {
        if (__mockState.authThrows) {
          throw new Error("Authentication required to view users");
        }
        return __mockState.user;
      },
    },
    functions: {
      invoke: async (name, payload) => {
        const fn = __mockState.functions[name];
        if (!fn) throw new Error(`Function not mocked: ${name}`);
        return fn(payload);
      },
    },
    asServiceRole: {
      integrations,
      entities: new Proxy(
        {},
        {
          get(_target, name) {
            const e = __mockState.entities[name] || {};
            return {
              get: e.get || (async () => null),
              list: e.list || (async () => []),
              filter: async (query, options) => {
                const fn = e.filterFn || (() => []);
                const result = await fn(query, options);
                // Sem options → array; com options → page object { items, ... }
                if (options && Array.isArray(result)) {
                  return { items: result, next_cursor: null, has_more: false };
                }
                return result;
              },
              create: e.create || (async (data) => ({ id: "mock-created-id", ...data })),
              update: e.update || (async (id, data) => ({ id, ...data })),
              delete: e.delete || (async () => {}),
              count: e.count || (async () => 0),
            };
          },
        }
      ),
      connectors: {
        getConnection: async (type) => {
          const c = __mockState.connectors[type] || {};
          return { accessToken: c.accessToken || "mock-token" };
        },
      },
    },
  };
}

/** Reseta o estado compartilhado entre testes de funções backend. */
export function __resetMockState() {
  __mockState.user = null;
  __mockState.authThrows = false;
  __mockState.entities = {};
  __mockState.connectors = {};
  __mockState.functions = {};
  __mockState.files = { uploadPrivateFile: null, resolveSignedUrl: null };
}
