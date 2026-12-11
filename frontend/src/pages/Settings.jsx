import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileText,
  FolderOpen,
  HardDrive,
  Layers3,
  RefreshCw,
  Server,
  Settings as SettingsIcon,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Users,
  X,
} from 'lucide-react'
import { contactApi, getApiError } from '../api/client'
import { useToast } from '../components/ToastProvider'
import { Spinner } from '../components/Loaders'
import { downloadBlob, filenameFromDisposition, formatDate } from '../utils/format'

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'

const TECH_STACK = [
  'React 18',
  'Vite',
  'Spring Boot 3',
  'Spring Web',
  'Spring Data JPA',
  'Hibernate',
  'Bean Validation',
  'MySQL 8',
  'Maven',
]

export default function Settings() {
  const { pushToast } = useToast()
  const fileInputRef = useRef(null)
  const [health, setHealth] = useState(null)
  const [healthLoading, setHealthLoading] = useState(true)
  const [healthError, setHealthError] = useState('')
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState(null)
  const [importError, setImportError] = useState('')
  const [dragging, setDragging] = useState(false)

  const loadHealth = () => {
    setHealthLoading(true)
    setHealthError('')
    contactApi
      .health()
      .then((data) => setHealth(data))
      .catch((apiError) => setHealthError(getApiError(apiError).message))
      .finally(() => setHealthLoading(false))
  }

  useEffect(() => {
    loadHealth()
  }, [])

  const handleExport = async () => {
    if (!health?.totalContacts) {
      pushToast({
        type: 'info',
        title: 'Nothing to export',
        message: 'Add a contact before creating a backup.',
      })
      return
    }
    setExporting(true)
    try {
      const response = await contactApi.exportAll()
      const filename = filenameFromDisposition(
        response.headers['content-disposition'],
        'contacts.vcf',
      )
      downloadBlob(response.data, filename)
      pushToast({ type: 'success', title: 'Backup downloaded', message: filename })
    } catch (apiError) {
      pushToast({ type: 'error', title: 'Export failed', message: getApiError(apiError).message })
    } finally {
      setExporting(false)
    }
  }

  const importFile = async (file) => {
    if (!file) return
    if (!/\.(vcf|vcard|txt)$/i.test(file.name)) {
      setImportError('Choose a .vcf, .vcard or .txt vCard file.')
      pushToast({ type: 'error', title: 'Unsupported file', message: 'Upload a standard .vcf vCard file.' })
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setImportError('The file is larger than the 2 MB upload limit.')
      return
    }

    setImporting(true)
    setImportError('')
    setImportResult(null)
    try {
      const result = await contactApi.importVcards(file)
      setImportResult({ ...result, filename: file.name })
      if (result.imported > 0) {
        pushToast({
          type: 'success',
          title: 'vCard import complete',
          message: `${result.imported} contact${result.imported === 1 ? '' : 's'} imported from ${file.name}.`,
        })
      } else {
        pushToast({
          type: 'warning',
          title: 'No contacts imported',
          message: 'Every entry was a duplicate or invalid. Review the import report below.',
        })
      }
      loadHealth()
    } catch (apiError) {
      const parsed = getApiError(apiError)
      setImportError(parsed.message)
      pushToast({ type: 'error', title: 'Import failed', message: parsed.message })
    } finally {
      setImporting(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setDragging(false)
    const file = event.dataTransfer.files?.[0]
    importFile(file)
  }

  const resetPreferences = () => {
    localStorage.removeItem('cms.sidebar.collapsed')
    pushToast({
      type: 'success',
      title: 'Interface preferences reset',
      message: 'The sidebar will return to its expanded state after the next page load.',
    })
  }

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-heading">
          <span className="eyebrow">
            <SettingsIcon size={14} /> Workspace
          </span>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">
            Back up your address book, import contacts and inspect the backend connection.
          </p>
        </div>
      </header>

      <div className="settings-grid">
        <section className="card settings-card">
          <header className="card-heading">
            <div className="card-heading-icon">
              <HardDrive size={18} />
            </div>
            <div>
              <h2>Backup & restore</h2>
              <p>Move contacts between this app and any standard contacts application.</p>
            </div>
          </header>

          <div className="setting-block">
            <div className="setting-row">
              <span className="setting-icon tone-indigo">
                <Download size={18} />
              </span>
              <div>
                <strong>Export all contacts</strong>
                <p>Download every record as a vCard (.vcf) file.</p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleExport} disabled={exporting}>
                {exporting ? <Spinner size={15} /> : <Download size={15} />}
                {exporting ? 'Exporting…' : 'Export'}
              </button>
            </div>

            <div
              className={`dropzone ${dragging ? 'dragging' : ''}`}
              onDragOver={(event) => {
                event.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') fileInputRef.current?.click()
              }}
              role="button"
              tabIndex={0}
              aria-label="Import a vCard file"
            >
              <span className="dropzone-icon">
                <UploadCloud size={24} />
              </span>
              <strong>{importing ? 'Importing contacts…' : 'Import a vCard file'}</strong>
              <p>Drag and drop a .vcf file here, or click to browse. Maximum 2 MB.</p>
              <span className="btn btn-secondary btn-sm">
                {importing ? <Spinner size={15} /> : <FolderOpen size={15} />}
                {importing ? 'Please wait…' : 'Choose .vcf file'}
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".vcf,.vcard,.txt,text/vcard,text/x-vcard"
                hidden
                onChange={(event) => importFile(event.target.files?.[0])}
              />
            </div>

            {importError ? (
              <div className="import-alert error">
                <AlertTriangle size={17} />
                <span>{importError}</span>
              </div>
            ) : null}

            {importResult ? (
              <div className="import-report">
                <div className="import-report-head">
                  <span className="import-report-icon">
                    <FileText size={18} />
                  </span>
                  <div>
                    <strong>Import report</strong>
                    <p>{importResult.filename}</p>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => setImportResult(null)}
                    aria-label="Close import report"
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="import-stats">
                  <div>
                    <strong>{importResult.totalEntries}</strong>
                    <span>Entries</span>
                  </div>
                  <div className="success">
                    <strong>{importResult.imported}</strong>
                    <span>Imported</span>
                  </div>
                  <div>
                    <strong>{importResult.skippedDuplicates}</strong>
                    <span>Duplicates</span>
                  </div>
                  <div>
                    <strong>{importResult.skippedInvalid}</strong>
                    <span>Invalid</span>
                  </div>
                </div>
                {importResult.errors?.length ? (
                  <ul className="import-errors">
                    {importResult.errors.map((message) => (
                      <li key={message}>{message}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="import-clean">
                    <CheckCircle2 size={15} /> Every valid entry was imported without issues.
                  </p>
                )}
              </div>
            ) : null}
          </div>
        </section>

        <section className="card settings-card">
          <header className="card-heading">
            <div className="card-heading-icon">
              <Server size={18} />
            </div>
            <div>
              <h2>System status</h2>
              <p>Live information from the Spring Boot backend.</p>
            </div>
            <button
              type="button"
              className="icon-btn bordered"
              onClick={loadHealth}
              title="Refresh system status"
              aria-label="Refresh system status"
            >
              <RefreshCw size={16} className={healthLoading ? 'spin' : ''} />
            </button>
          </header>

          <div className="system-status">
            <div className="status-row">
              <span className="setting-icon tone-teal">
                <Server size={18} />
              </span>
              <div>
                <strong>Java REST API</strong>
                <p>Spring Boot on port 8080</p>
              </div>
              <span className={`system-pill ${healthError ? 'offline' : health ? 'online' : 'checking'}`}>
                <span className="status-dot" />
                {healthError ? 'Offline' : health ? 'Online' : 'Checking'}
              </span>
            </div>

            <div className="status-row">
              <span className="setting-icon tone-blue">
                <Database size={18} />
              </span>
              <div>
                <strong>MySQL database</strong>
                <p>contact_management_db</p>
              </div>
              <span className={`system-pill ${healthError ? 'offline' : health ? 'online' : 'checking'}`}>
                <span className="status-dot" />
                {healthError ? 'Unavailable' : health ? 'Connected' : 'Checking'}
              </span>
            </div>

            <div className="status-row">
              <span className="setting-icon tone-violet">
                <Users size={18} />
              </span>
              <div>
                <strong>Stored contacts</strong>
                <p>Live row count from the database</p>
              </div>
              <strong className="status-value">{health?.totalContacts ?? '—'}</strong>
            </div>

            <div className="status-row">
              <span className="setting-icon tone-amber">
                <Server size={18} />
              </span>
              <div>
                <strong>API endpoint</strong>
                <p className="break">{API_BASE}</p>
              </div>
            </div>
          </div>

          {healthError ? (
            <div className="import-alert error">
              <AlertTriangle size={17} />
              <span>{healthError}</span>
            </div>
          ) : null}

          {health?.serverTime ? (
            <p className="settings-footnote">Checked {formatDate(health.serverTime, true)}</p>
          ) : null}
        </section>

        <section className="card settings-card">
          <header className="card-heading">
            <div className="card-heading-icon">
              <Sparkles size={18} />
            </div>
            <div>
              <h2>Interface preferences</h2>
              <p>Small display settings are stored only in this browser.</p>
            </div>
          </header>

          <div className="setting-block">
            <div className="setting-row">
              <span className="setting-icon tone-rose">
                <Layers3 size={18} />
              </span>
              <div>
                <strong>Sidebar preference</strong>
                <p>Reset the collapsed/expanded state used by the navigation.</p>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={resetPreferences}>
                Reset
              </button>
            </div>

            <div className="preference-note">
              <ShieldCheck size={18} />
              <div>
                <strong>Contact data never uses localStorage.</strong>
                <p>
                  Only the sidebar preference is stored locally. Every contact, search and statistic
                  comes from the Java backend and MySQL.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="card settings-card">
          <header className="card-heading">
            <div className="card-heading-icon">
              <Database size={18} />
            </div>
            <div>
              <h2>About this project</h2>
              <p>Contact Management System — full-stack engineering mini-project.</p>
            </div>
          </header>

          <div className="about-project">
            <div className="about-mark">CM</div>
            <div>
              <h3>Contactly</h3>
              <p>
                A three-tier contact management app with a React presentation layer, a Java
                Spring Boot business layer, and MySQL persistence through Spring Data JPA.
              </p>
            </div>
          </div>

          <div className="tech-chips">
            {TECH_STACK.map((tech) => (
              <span key={tech}>{tech}</span>
            ))}
          </div>

          <div className="architecture-flow">
            <span>React UI</span>
            <i>→</i>
            <span>REST API</span>
            <i>→</i>
            <span>Service</span>
            <i>→</i>
            <span>JPA</span>
            <i>→</i>
            <span>MySQL</span>
          </div>
        </section>
      </div>
    </div>
  )
}
