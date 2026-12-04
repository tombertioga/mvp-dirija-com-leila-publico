import { useEffect, useState } from "react";
import { Save, Check, Loader2, AlertCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useSiteConfig } from "@/lib/SiteConfigContext";
import { AtlasCard, AtlasSectionHeader } from "../atlasPrimitives";
import { Input, Textarea, Button } from "@/components/ds/index";

const GROUPS = [
  {
    title: "Dados da contratada (contratos — privados)",
    items: [
      { key: "fullName", label: "Nome completo da contratada (usado no contrato)", placeholder: "Nome e sobrenomes" },
      { key: "cpfContratada", label: "CPF da contratada", placeholder: "Somente números" },
      { key: "enderecoContratada", label: "Endereço completo da contratada", placeholder: "Rua, número, bairro, cidade/UF, CEP" },
    ],
  },
  {
    title: "Identidade pública",
    items: [
      { key: "name", label: "Nome curto (logo)", placeholder: "Leila" },
      { key: "nomeComercial", label: "Nome comercial", placeholder: "Dirija com Leila" },
      { key: "tagline", label: "Slogan", placeholder: "Educação no Trânsito" },
      { key: "role", label: "Função", placeholder: "Instrutora Particular" },
      { key: "city", label: "Cidade", placeholder: "Bertioga" },
    ],
  },
  {
    title: "Contato público",
    items: [
      { key: "whatsappNumber", label: "WhatsApp (só números, com DDI)", placeholder: "5513999999999" },
      { key: "phoneDisplay", label: "Telefone (exibição)", placeholder: "(13) 99999-9999" },
      { key: "instagram", label: "Instagram", placeholder: "@leila.transito" },
      { key: "instagramUrl", label: "Link do Instagram", placeholder: "https://instagram.com/..." },
      { key: "facebook", label: "Facebook", placeholder: "Página comercial" },
      { key: "facebookUrl", label: "Link do Facebook", placeholder: "https://facebook.com/..." },
      { key: "address", label: "Endereço ou área de atendimento pública", placeholder: "Informe a região atendida; evite endereço residencial" },
      { key: "hours", label: "Horário de atendimento", placeholder: "Seg. a Sáb. · 08h às 18h" },
    ],
  },
  {
    title: "Mensagens e compartilhamento",
    items: [
      { key: "defaultWhatsappMessage", label: "Mensagem padrão do WhatsApp", textarea: true, placeholder: "Olá! Gostaria de saber mais sobre os programas de aulas." },
      { key: "shareTitle", label: "Título ao compartilhar", placeholder: "Instrutora Particular | Bertioga" },
      { key: "shareDescription", label: "Descrição ao compartilhar", placeholder: "Aprenda a dirigir com confiança." },
    ],
  },
];

const PUBLIC_KEYS = GROUPS.flatMap((g) => g.items.map((i) => i.key)).filter((key) =>
  !["fullName", "cpfContratada", "enderecoContratada"].includes(key)
);
const PRIVATE_KEYS = ["fullName", "cpfContratada", "enderecoContratada"];
const ALL_KEYS = [...PUBLIC_KEYS, ...PRIVATE_KEYS];
const EMPTY = Object.fromEntries(ALL_KEYS.map((k) => [k, ""]));
const unwrap = (value) => Array.isArray(value) ? value[0] : value?.data?.[0] ?? value?.[0] ?? null;

async function salvarEntidade(entity, recordId, payload) {
  return recordId
    ? entity.update(recordId, payload)
    : entity.create(payload);
}

export default function Configuracoes() {
  const { setConfig } = useSiteConfig();
  const [form, setForm] = useState(EMPTY);
  const [publicRecordId, setPublicRecordId] = useState(null);
  const [privateRecordId, setPrivateRecordId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [publicResult, privateResult, legacyResult] = await Promise.all([
          base44.entities.SiteConfigPublic.list(),
          base44.entities.SiteConfigPrivate.list(),
          base44.entities.SiteConfig.list(),
        ]);
        const publicRec = unwrap(publicResult);
        const privateRec = unwrap(privateResult);
        const legacyRec = unwrap(legacyResult) || {};
        if (!active) return;
        setPublicRecordId(publicRec?.id ?? null);
        setPrivateRecordId(privateRec?.id ?? null);
        // Compatibilidade/migração: dados legados preenchem apenas campos
        // ainda ausentes nas entidades separadas.
        setForm({
          ...EMPTY,
          ...legacyRec,
          ...publicRec,
          ...privateRec,
        });
      } catch {
        if (active) setError("Não foi possível carregar todas as configurações. Atualize a página e tente novamente.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const onChange = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setSaved(false);
    setError("");
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const publicPayload = Object.fromEntries(PUBLIC_KEYS.map((key) => [key, form[key] ?? ""]));
      const privatePayload = Object.fromEntries(PRIVATE_KEYS.map((key) => [key, form[key] ?? ""]));
      const publicRec = await salvarEntidade(base44.entities.SiteConfigPublic, publicRecordId, publicPayload);
      if (publicRec?.id) setPublicRecordId(publicRec.id);
      // Atualiza o site assim que a parte pública é persistida.
      setConfig(publicRec);

      const privateRec = await salvarEntidade(base44.entities.SiteConfigPrivate, privateRecordId, privatePayload);
      if (privateRec?.id) setPrivateRecordId(privateRec.id);
      setSaved(true);
    } catch {
      setError("Não foi possível salvar as configurações separadas. Verifique as permissões e tente novamente; se a falha persistir, confira os registros antes de repetir.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Carregando configurações...
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <AtlasSectionHeader
        eyebrow="Preferências"
        title="Configurações"
        description="Os dados públicos alimentam o site. CPF e endereço completo ficam separados e são usados somente na emissão de contratos."
      />

      {GROUPS.map((group) => (
        <AtlasCard key={group.title} title={group.title}>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {group.items.map((item) => (
              <div key={item.key} className={item.textarea ? "lg:col-span-2" : ""}>
                <label className="mb-1.5 block text-caption font-medium text-muted-foreground">
                  {item.label}
                </label>
                {item.textarea ? (
                  <Textarea
                    value={form[item.key] ?? ""}
                    onChange={onChange(item.key)}
                    placeholder={item.placeholder}
                    className="min-h-[80px]"
                  />
                ) : (
                  <Input
                    value={form[item.key] ?? ""}
                    onChange={onChange(item.key)}
                    placeholder={item.placeholder}
                  />
                )}
              </div>
            ))}
          </div>
        </AtlasCard>
      ))}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg" disabled={saving}>
          {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
          Salvar configurações
        </Button>
        {saved && (
          <span className="inline-flex items-center gap-1.5 text-body-sm font-medium text-success-700">
            <Check className="h-4 w-4" /> Salvo — dados públicos e privados atualizados separadamente.
          </span>
        )}
        {error && (
          <span className="inline-flex items-center gap-1.5 text-body-sm font-medium text-destructive">
            <AlertCircle className="h-4 w-4" /> {error}
          </span>
        )}
      </div>
    </form>
  );
}
