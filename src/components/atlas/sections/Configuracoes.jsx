import { useEffect, useState } from "react";
import { Save, Check, Loader2, AlertCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useSiteConfig } from "@/lib/SiteConfigContext";
import { AtlasCard, AtlasSectionHeader } from "../atlasPrimitives";
import { Input, Textarea, Button } from "@/components/ds/index";

const GROUPS = [
  {
    title: "Dados da contratada (contratos)",
    items: [
      { key: "fullName", label: "Nome completo da contratada (usado no contrato)", placeholder: "Nome e sobrenomes" },
      { key: "nomeComercial", label: "Nome comercial", placeholder: "Dirija com Leila" },
      { key: "cpfContratada", label: "CPF da contratada", placeholder: "Somente números" },
      { key: "enderecoContratada", label: "Endereço completo da contratada", placeholder: "Rua, número, bairro, cidade/UF, CEP" },
    ],
  },
  {
    title: "Identidade",
    items: [
      { key: "name", label: "Nome curto (logo)", placeholder: "Leila" },
      { key: "tagline", label: "Slogan", placeholder: "Educação no Trânsito" },
      { key: "role", label: "Função", placeholder: "Instrutora Particular" },
      { key: "city", label: "Cidade", placeholder: "Bertioga" },
    ],
  },
  {
    title: "Contato",
    items: [
      { key: "whatsappNumber", label: "WhatsApp (só números, com DDI)", placeholder: "5513999999999" },
      { key: "phoneDisplay", label: "Telefone (exibição)", placeholder: "(13) 99999-9999" },
      { key: "instagram", label: "Instagram", placeholder: "@leila.transito" },
      { key: "instagramUrl", label: "Link do Instagram", placeholder: "https://instagram.com/..." },
      { key: "facebook", label: "Facebook", placeholder: "Leila Fraleoni" },
      { key: "facebookUrl", label: "Link do Facebook", placeholder: "https://facebook.com/..." },
      { key: "address", label: "Endereço ou área de atendimento", placeholder: "Informe a região atendida; não use endereço residencial sem necessidade" },
      { key: "hours", label: "Horário de atendimento", placeholder: "Seg. a Sáb. · 08h às 18h" },
    ],
  },
  {
    title: "Mensagens e compartilhamento",
    items: [
      { key: "defaultWhatsappMessage", label: "Mensagem padrão do WhatsApp", textarea: true, placeholder: "Olá, Leila! Gostaria de saber mais sobre os programas de aulas." },
      { key: "shareTitle", label: "Título ao compartilhar", placeholder: "Leila Fraleoni — Instrutora Particular | Bertioga" },
      { key: "shareDescription", label: "Descrição ao compartilhar", placeholder: "Aprenda a dirigir com confiança em Bertioga." },
    ],
  },
];

const ALL_KEYS = GROUPS.flatMap((g) => g.items.map((i) => i.key));
const EMPTY = Object.fromEntries(ALL_KEYS.map((k) => [k, ""]));

export default function Configuracoes() {
  const { setConfig } = useSiteConfig();
  const [form, setForm] = useState(EMPTY);
  const [recordId, setRecordId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const records = /** @type {any} */ (await base44.entities.SiteConfig.list());
        const rec = Array.isArray(records) ? records[0] : records?.data?.[0];
        if (active && rec) {
          setRecordId(rec.id);
          setForm({ ...EMPTY, ...rec });
        }
      } catch {
        /* sem registro ainda — usa campos vazios */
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
      let rec;
      if (recordId) {
        rec = await base44.entities.SiteConfig.update(recordId, form);
      } else {
        rec = await base44.entities.SiteConfig.create(form);
        if (rec?.id) setRecordId(rec.id);
      }
      setConfig(rec);
      setSaved(true);
    } catch (err) {
      setError("Não foi possível salvar. Verifique os campos e tente novamente.");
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
        description="Ajuste as informações do site. Ao salvar, o site público passa a usar estes valores."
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
            <Check className="h-4 w-4" /> Salvo — o site já está usando os novos valores.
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