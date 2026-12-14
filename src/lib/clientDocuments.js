import { parseClientProfile, formatCpf } from "./clientProfile";
import { createOfficeDocx, createOfficePdf } from "./generateContract";
import models from "../assets/contracts/client-documents.json";

export function clientDocumentRows(client, form) {
  const person = parseClientProfile(client);
  if (!["power", "declaration"].includes(form.kind)) throw new Error("Escolha o documento.");
  if (!form.city.trim()) throw new Error("Informe a cidade da assinatura.");
  const qualification = `${person.name}, ${person.nationality}, ${person.marital_status.toLowerCase()}${person.profession ? `, ${person.profession}` : ""}, CPF nº ${formatCpf(person.cpf)}, residente e domiciliado(a) em ${person.address.replace(/\s+/g, " ")}`;
  const title = form.kind === "power" ? "PROCURAÇÃO" : "DECLARAÇÃO DE HIPOSSUFICIÊNCIA ECONÔMICA";
  let date;
  if (form.electronic) date = `${form.city.trim()}, data da assinatura eletrônica.`;
  else {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date) || !Number.isFinite(Date.parse(`${form.date}T12:00:00Z`)) || new Date(`${form.date}T12:00:00Z`).toISOString().slice(0, 10) !== form.date) throw new Error("Informe uma data válida.");
    date = `${form.city.trim()}, ${new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "numeric", month: "long", year: "numeric" }).format(new Date(`${form.date}T12:00:00Z`))}.`;
  }
  const paragraphs = form.kind === "power" ? [`OUTORGANTE: ${qualification}.`, ...models.power]
    : [`Eu, ${qualification}, declaro para os devidos fins, especialmente para a obtenção dos benefícios da Justiça Gratuita, que não possuo condições financeiras de arcar com as custas processuais e honorários advocatícios sem prejuízo do meu próprio sustento ou de minha família.`, ...models.declaration];
  return [{ text: title, title: true }, ...paragraphs.map((text) => ({ text })), { text: date, date: true },
    { text: `${person.name} — ${form.kind === "power" ? "OUTORGANTE" : "DECLARANTE"}`, signature: true }];
}

export async function downloadClientDocument(client, form, format) {
  const rows = clientDocumentRows(client, form);
  const title = form.kind === "power" ? "Procuração" : "Declaração de hipossuficiência";
  const name = `${form.kind === "power" ? "procuracao" : "declaracao-hipossuficiencia"}-${client.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").slice(0, 70)}`;
  if (format === "pdf") (await createOfficePdf(rows, {}, title, title)).save(`${name}.pdf`);
  else {
    const blob = await createOfficeDocx(rows, {}, title, title, true);
    const url = URL.createObjectURL(blob), link = document.createElement("a");
    link.href = url; link.download = `${name}.docx`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}
