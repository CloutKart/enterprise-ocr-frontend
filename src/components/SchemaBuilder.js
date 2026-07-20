import React, { useState, useCallback } from 'react';
import { Plus, Trash2, Table2, ChevronRight, AlertCircle, X } from 'lucide-react';
import './SchemaBuilder.css';

const FIELD_TYPES = ['string', 'number', 'integer', 'boolean'];

const DEFAULT_FIELDS = [
  { name: '', type: 'string', required: true },
];

/**
 * SchemaBuilder — modal that lets the user define the expected columns
 * (JSON Schema) of the tables they want to extract.
 *
 * Props:
 *   onConfirm(schema: object) — called with a fully-formed JSON Schema object
 *   onCancel()                — called when user dismisses without confirming
 *   tablePreview              — optional base64 image URL of the cropped table
 *   pageNumber                — optional page number where the table was found
 *   tableIndex                — optional 0-indexed table number
 */
const SchemaBuilder = ({ onConfirm, onCancel, tablePreview = null, pageNumber = null, tableIndex = null }) => {
  const [fields, setFields] = useState(DEFAULT_FIELDS);
  const [jsonMode, setJsonMode] = useState(false);
  const [rawJson, setRawJson] = useState('');
  const [jsonError, setJsonError] = useState('');
  const [globalError, setGlobalError] = useState('');

  // ── Field helpers ──────────────────────────────────────────────────────────

  const addField = () => {
    setFields(prev => [...prev, { name: '', type: 'string', required: true }]);
    setGlobalError('');
  };

  const removeField = (idx) => {
    setFields(prev => prev.filter((_, i) => i !== idx));
    setGlobalError('');
  };

  const updateField = (idx, key, value) => {
    setFields(prev => prev.map((f, i) => i === idx ? { ...f, [key]: value } : f));
    setGlobalError('');
  };

  // ── Build JSON Schema from fields ─────────────────────────────────────────

  const buildSchema = useCallback(() => {
    const properties = {};
    const required = [];
    for (const f of fields) {
      if (!f.name.trim()) continue;
      properties[f.name.trim()] = { type: f.type };
      if (f.required) required.push(f.name.trim());
    }
    return {
      type: 'array',
      items: {
        type: 'object',
        properties,
        required,
      },
    };
  }, [fields]);

  // ── Validation & confirmation ──────────────────────────────────────────────

  const handleConfirm = () => {
    if (jsonMode) {
      // Validate raw JSON
      try {
        const parsed = JSON.parse(rawJson);
        if (!parsed.type) {
          setJsonError('Schema must have a "type" property.');
          return;
        }
        setJsonError('');
        onConfirm(parsed);
      } catch (e) {
        setJsonError(`Invalid JSON: ${e.message}`);
      }
      return;
    }

    // Visual builder validation
    const names = fields.map(f => f.name.trim()).filter(Boolean);
    if (names.length === 0) {
      setGlobalError('Add at least one column field.');
      return;
    }
    const duplicates = names.filter((n, i) => names.indexOf(n) !== i);
    if (duplicates.length > 0) {
      setGlobalError(`Duplicate field names: ${duplicates.join(', ')}`);
      return;
    }
    const emptyNames = fields.some(f => !f.name.trim());
    if (emptyNames) {
      setGlobalError('All fields must have a name.');
      return;
    }

    setGlobalError('');
    onConfirm(buildSchema());
  };

  const handleJsonToggle = () => {
    if (!jsonMode) {
      // Pre-populate raw JSON editor with the current visual schema
      setRawJson(JSON.stringify(buildSchema(), null, 2));
    }
    setJsonMode(v => !v);
    setJsonError('');
    setGlobalError('');
  };

  // ── Preview ───────────────────────────────────────────────────────────────

  const schemaPreview = jsonMode
    ? rawJson
    : JSON.stringify(buildSchema(), null, 2);

  return (
    <div className="schema-overlay" role="dialog" aria-modal="true" aria-labelledby="schema-title">
      <div className="schema-modal">
        {/* Header */}
        <div className="schema-header">
          <div className="schema-header-left">
            <Table2 size={22} className="schema-header-icon" />
            <div>
              <h2 id="schema-title">
                {pageNumber !== null
                  ? `Define Schema: Page ${pageNumber}, Table ${tableIndex + 1}`
                  : 'Define Table Schema'}
              </h2>
              <p>
                {pageNumber !== null
                  ? 'A table layout was detected on this page. Set the target structure for extraction:'
                  : 'Tell Qwen2.5-VL exactly what columns to extract from detected tables.'}
              </p>
            </div>
          </div>
          <button className="schema-close-btn" onClick={onCancel} aria-label="Cancel">
            <X size={20} />
          </button>
        </div>

        {/* Mode Toggle */}
        <div className="schema-mode-bar">
          <button
            className={`mode-tab ${!jsonMode ? 'active' : ''}`}
            onClick={() => setJsonMode(false)}
          >
            Visual Builder
          </button>
          <button
            className={`mode-tab ${jsonMode ? 'active' : ''}`}
            onClick={handleJsonToggle}
          >
            Raw JSON Schema
          </button>
        </div>

        <div className="schema-body">
          {/* Visual Table Crop Preview */}
          {tablePreview && (
            <div className="schema-table-preview-wrap">
              <label className="field-label">Detected Table Crop (Visual Guide)</label>
              <div className="schema-table-preview-box">
                <img src={tablePreview} alt="Detected Table Crop" className="schema-table-preview-img" />
              </div>
            </div>
          )}

          {jsonMode ? (
            /* ── Raw JSON editor ── */
            <div className="json-editor-wrap">
              <label className="field-label">
                Paste or edit your JSON Schema below:
              </label>
              <textarea
                className={`json-editor ${jsonError ? 'has-error' : ''}`}
                value={rawJson}
                onChange={e => { setRawJson(e.target.value); setJsonError(''); }}
                spellCheck={false}
                rows={14}
                placeholder='{"type":"array","items":{"type":"object","properties":{...},"required":[...]}}'
              />
              {jsonError && (
                <div className="field-error">
                  <AlertCircle size={14} /> {jsonError}
                </div>
              )}
            </div>
          ) : (
            /* ── Visual builder ── */
            <div className="visual-builder">
              <div className="fields-header">
                <span className="fields-label">Table Columns</span>
                <span className="fields-hint">Each column maps to one field in the extracted JSON.</span>
              </div>

              <div className="fields-list">
                {fields.map((field, idx) => (
                  <div key={idx} className="field-row">
                    <div className="field-index">{idx + 1}</div>

                    <div className="field-name-wrap">
                      <input
                        className="field-input"
                        type="text"
                        placeholder="Column name (e.g. Item, Qty, Price)"
                        value={field.name}
                        onChange={e => updateField(idx, 'name', e.target.value)}
                        aria-label={`Column ${idx + 1} name`}
                      />
                    </div>

                    <div className="field-type-wrap">
                      <select
                        className="field-select"
                        value={field.type}
                        onChange={e => updateField(idx, 'type', e.target.value)}
                        aria-label={`Column ${idx + 1} type`}
                      >
                        {FIELD_TYPES.map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>

                    <label className="field-required-wrap" title="Mark as required">
                      <input
                        type="checkbox"
                        checked={field.required}
                        onChange={e => updateField(idx, 'required', e.target.checked)}
                      />
                      <span className="req-label">Required</span>
                    </label>

                    <button
                      className="field-remove-btn"
                      onClick={() => removeField(idx)}
                      disabled={fields.length === 1}
                      aria-label={`Remove column ${idx + 1}`}
                      title="Remove column"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>

              <button className="add-field-btn" onClick={addField}>
                <Plus size={15} /> Add Column
              </button>

              {globalError && (
                <div className="field-error global-error">
                  <AlertCircle size={14} /> {globalError}
                </div>
              )}

              {/* Live preview */}
              <details className="schema-preview-wrap">
                <summary className="schema-preview-toggle">
                  Preview Generated Schema
                </summary>
                <pre className="schema-preview-code">{schemaPreview}</pre>
              </details>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="schema-footer">
          <button className="schema-btn secondary" onClick={onCancel}>
            Cancel
          </button>
          <button className="schema-btn primary" onClick={handleConfirm}>
            <ChevronRight size={16} />
            Start Extraction
          </button>
        </div>
      </div>
    </div>
  );
};

export default SchemaBuilder;
