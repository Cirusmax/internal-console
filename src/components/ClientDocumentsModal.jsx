import { useRef, useState } from "react";
import { FormDialog } from "./FormDialog";
import { parseClientProfile } from "../lib/clientProfile";
import { currentContractDate } from "../lib/contractData";

export function ClientDocumentsModal({ client, onClose, onContract, onEditClient }) {
  const [form, setForm] = useState({ kind: "contract", city: "São João del-Rei", electronic: true, date: currentContractDate() });
  const [busy, setBusy] = useState(false), [error, setError] = useState(null);
  const generating = useRef(false);
  let profileError; try { parseClientProfile(client); } catch (err) { profileError = err.message; }
  const generate = async (event) => {
    event.preventDefault(); if (generating.current) return;
    if (form.kind === "contract") { onContract(client); return; }
    generating.current = true; setBusy(true); setError(null);
    try { const { downloadClientDocument } = await import("../lib/clientDocuments"); await downloadClientDocument(client, form, event.nativeEvent.submitter?.value || "pdf"); }
    catch (err) { setError(err.message || "Não foi possível gerar o documento."); }
    finally { setBusy(false); generating.current = false; }
  };
  return <FormDialog title="Gerar documentos" busy={busy} onClose={onClose}>
    <p>{client.name}</p>
    {profileError ? <><div className="form-error">Complete o cadastro antes de gerar documentos: {profileError}</div><button className="btn btn--primary" onClick={onEditClient}>Completar cadastro</button></> :
    <form onSubmit={generate}><fieldset className="form-fields" disabled={busy}>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="form-field"><label htmlFor="document-kind">Documento</label><select id="document-kind" value={form.kind} onChange={(event) => { setForm({ ...form, kind: event.target.value }); setError(null); }}>
        <option value="contract">Contrato de honorários</option><option value="power">Procuração</option><option value="declaration">Declaração de hipossuficiência</option>
      </select></div>
      {form.kind !== "contract" && <>
        <div className="form-field"><label htmlFor="document-city">Cidade da assinatura</label><input id="document-city" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
        <div className="form-field"><label htmlFor="document-signing">Data da assinatura</label><select id="document-signing" value={form.electronic ? "electronic" : "date"} onChange={(e) => setForm({ ...form, electronic: e.target.value === "electronic" })}><option value="electronic">Data da assinatura eletrônica</option><option value="date">Informar data</option></select></div>
        {!form.electronic && <div className="form-field"><label htmlFor="document-date">Data</label><input id="document-date" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>}
        <p className="contract-note">{form.kind === "power" ? "Modelo do escritório com Giovanni Antonio de Almeida Junior como outorgado e os poderes do modelo fornecido." : "Declaração pessoal de insuficiência de recursos conforme o modelo do escritório."} O documento será assinado pelo cliente.</p>
      </>}
      <div className="modal-actions"><button type="button" className="btn btn--ghost" onClick={onClose}>Fechar</button>
        {form.kind === "contract" ? <button className="btn btn--primary">Continuar para contrato</button> : <><button value="docx" className="btn btn--ghost">Baixar Word</button><button value="pdf" className="btn btn--primary">{busy ? "Gerando..." : "Baixar PDF"}</button></>}
      </div>
    </fieldset></form>}
  </FormDialog>;
}
