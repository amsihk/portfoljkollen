import { useRef, useState } from "react";
import { importPortfolioCsv } from "./api";
import "./CsvImportCard.css";

// Sample Swedish CSV content so any user can test CSV import immediately
const SAMPLE_CSV_CONTENT = [
  "Kortnamn;Namn;Volym;GAV (SEK);Valuta;Typ",
  "INVE B;Investor AB Class B;100;310,50;SEK;STOCK",
  "VOLV B;Volvo AB Class B;80;275,00;SEK;STOCK",
  "ATCO B;Atlas Copco AB Class B;150;155,00;SEK;STOCK",
  "AXFO;Axfood AB;50;250,00;SEK;STOCK",
].join("\n");

function CsvImportCard({ portfolioId, onImportSuccess }) {
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  // Trigger a client-side download of a valid Swedish sample CSV file
  const handleDownloadSample = () => {
    const blob = new Blob(["\ufeff" + SAMPLE_CSV_CONTENT], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "portfoljkollen_mall.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setSelectedFile(file);
    setError("");
    setResult(null);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setError("");
    setResult(null);

    try {
      const importRes = await importPortfolioCsv(portfolioId, selectedFile);
      setResult(importRes);
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      if (importRes.imported_count > 0 || importRes.updated_count > 0) {
        onImportSuccess();
      }
    } catch (err) {
      setError(err.message || "Något gick fel vid CSV-importen.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <section className="csv-import-card">
      <div className="csv-import-header">
        <div>
          <h3>Importera portfölj från CSV</h3>
          <p className="csv-import-subtitle">
            Ladda upp en exportfil från Avanza (<em>Mitt sammanställda innehav</em>{" "}
            eller <em>per konto</em>) eller en egen CSV-fil med kolumnerna{" "}
            <strong>Kortnamn/Ticker</strong>, <strong>Antal/Volym</strong> och{" "}
            <strong>GAV</strong>.
          </p>
        </div>
        <button
          type="button"
          className="btn-csv-sample"
          onClick={handleDownloadSample}
        >
          Ladda ner exempelfil (.csv)
        </button>
      </div>

      <div className="csv-upload-row">
        <label className="csv-file-picker">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            disabled={isUploading}
          />
          <span className="csv-file-name">
            {selectedFile ? selectedFile.name : "Välj en .csv-fil från din dator..."}
          </span>
        </label>

        <button
          type="button"
          className="btn-csv-upload"
          disabled={!selectedFile || isUploading}
          onClick={handleUpload}
        >
          {isUploading ? "Importerar..." : "Importera aktier"}
        </button>
      </div>

      {error && <div className="csv-feedback csv-error">{error}</div>}

      {result && (
        <div className="csv-feedback csv-success">
          <strong>
            Import klar: {result.imported_count} nya aktier lades till
            {result.updated_count > 0
              ? ` och ${result.updated_count} uppdaterades`
              : ""}
            .
          </strong>
          {result.skipped && result.skipped.length > 0 && (
            <div className="csv-skipped-list">
              <span>Hoppade över ({result.skipped.length}):</span>
              <ul>
                {result.skipped.slice(0, 6).map((item, idx) => (
                  <li key={idx}>
                    <strong>{item.label}</strong> – {item.reason}
                  </li>
                ))}
                {result.skipped.length > 6 && (
                  <li>...samt {result.skipped.length - 6} till.</li>
                )}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default CsvImportCard;
