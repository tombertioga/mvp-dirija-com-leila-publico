import { createContext, useContext, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { SITE as DEFAULTS, whatsappLink as defaultWhatsappLink } from "@/components/leila/site";

const SiteConfigContext = createContext(null);

/**
 * Carrega a configuração do site (entidade SiteConfig) e disponibiliza
 * para todo o site público. Enquanto não carrega (ou se não há registro),
 * usa os valores padrão do site.js.
 */
export function SiteConfigProvider({ children }) {
  const [config, setConfig] = useState(null);

  useEffect(() => {
    let active = true;
    base44.entities.SiteConfig.list()
      .then((records) => {
        if (!active) return;
        const result = /** @type {any} */ (records);
        const rec = Array.isArray(result) ? result[0] : result?.data?.[0];
        if (rec) setConfig(rec);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const configOverrides = {};
  if (config) {
    for (const [key, value] of Object.entries(config)) {
      if (value !== "" && value !== null && value !== undefined) {
        configOverrides[key] = value;
      }
    }
  }
  const site = { ...DEFAULTS, ...configOverrides };
  const whatsappLink = (message) => {
    const text = encodeURIComponent(message ?? site.defaultWhatsappMessage);
    return `https://wa.me/${site.whatsappNumber}?text=${text}`;
  };

  return (
    <SiteConfigContext.Provider value={{ site, whatsappLink, config, setConfig }}>
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig() {
  const ctx = useContext(SiteConfigContext);
  if (!ctx) {
    return { site: DEFAULTS, whatsappLink: defaultWhatsappLink, config: null, setConfig: () => {} };
  }
  return ctx;
}