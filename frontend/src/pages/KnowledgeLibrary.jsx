
import { useEffect, useRef, useState } from 'react';

import {
  Library,
  UploadCloud,
  FileText,
  Eye,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  BookOpen,
  RefreshCw,
  LoaderCircle,
} from 'lucide-react';

import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';

import Button from '../components/ui/Button';
import AILoader from '../components/common/AILoader';
import ConfirmModal from '../components/ui/ConfirmModal';

import {
  getDocuments,
  uploadDocument,
  getDocumentFile,
  deleteDocument,
  indexDocument,
} from '../services/documentService';

import './KnowledgeLibrary.css';


const MAX_FILE_SIZE = 10 * 1024 * 1024;


function formatFileSize(bytes) {

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

}


function formatDate(value) {

  return new Date(value).toLocaleDateString(
    'en-IN',
    {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }
  );

}


function KnowledgeLibrary() {

  const { token, logout } = useAuth();
  const { showToast } = useToast();

  const [documents, setDocuments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const [dragging, setDragging] = useState(false);

  const [selectedDocument, setSelectedDocument] =
    useState(null);

  const [deleting, setDeleting] = useState(false);
  const [viewingId, setViewingId] = useState(null);
  const [indexingId, setIndexingId] = useState(null);

  const fileInputRef = useRef(null);
  const uploadInProgress = useRef(false);
  const deleteInProgress = useRef(false);
  const indexInProgress = useRef(false);


  // Load private documents

  useEffect(() => {

    let active = true;

    async function loadDocuments() {

      setLoading(true);
      setLoadError('');

      try {

        const data = await getDocuments(token);

        if (active) {
          setDocuments(data);
        }

      } catch (error) {

        if (!active) return;

        if (error.status === 401 || error.status === 403) {
          logout();
          return;
        }

        setLoadError(error.message);

      } finally {

        if (active) {
          setLoading(false);
        }

      }

    }

    loadDocuments();

    return () => {
      active = false;
    };

  }, [token, logout, retryCount]);


  // Validate and upload a PDF

  async function handleUpload(file) {

    if (
  !file ||
  uploadInProgress.current ||
  indexInProgress.current ||
  deleteInProgress.current ||
  loading
) {
  return;
}

    setUploadError('');

    if (!file.name.toLowerCase().endsWith('.pdf')) {

      setUploadError('Only PDF files are supported.');

      return;

    }

    if (file.size === 0) {

      setUploadError('The selected file is empty.');

      return;

    }

    if (file.size > MAX_FILE_SIZE) {

      setUploadError('PDF files must not exceed 10 MB.');

      return;

    }

    uploadInProgress.current = true;

    setUploading(true);

    try {

      const document = await uploadDocument(file, token);

      setDocuments(previous => [
        document,
        ...previous,
      ]);

      if (document.status === 'ready') {

  showToast(
    'Your document is ready for AI retrieval!',
    'success'
  );

} else if (document.status === 'indexing_failed') {

  showToast(
    'PDF saved, but indexing failed. You can retry indexing below.',
    'error'
  );

} else {

  showToast(
    'PDF saved successfully. Indexing is still required.',
    'success'
  );

}

    } catch (error) {

      if (error.status === 401 || error.status === 403) {
        logout();
        return;
      }

      setUploadError(error.message);
      showToast(error.message, 'error');

    } finally {

      uploadInProgress.current = false;

      setUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

    }

  }


  // Handle file picker

  function handleFileChange(event) {

    const file = event.target.files?.[0];

    event.target.value = '';

    handleUpload(file);

  }


  // Handle drag and drop

  function handleDrop(event) {

    event.preventDefault();

    setDragging(false);

    if (
  uploading ||
  loading ||
  indexingId !== null ||
  deleting
) return;

    const files = event.dataTransfer.files;

    if (files.length > 1) {

      setUploadError(
        'Please upload one PDF at a time.'
      );

      return;

    }

    handleUpload(files[0]);

  }


  // Open a private PDF

  async function handleView(document) {

    if (viewingId !== null) return;

    // Open immediately to avoid popup blocking.
    const pdfWindow = window.open('', '_blank');

    if (!pdfWindow) {

      showToast(
        'Please allow popups to view your PDF.',
        'error'
      );

      return;

    }

    pdfWindow.opener = null;

    setViewingId(document.id);

    try {

      const blob = await getDocumentFile(
        document.id,
        token
      );

      const url = URL.createObjectURL(blob);

      if (pdfWindow.closed) {

        URL.revokeObjectURL(url);

        return;

      }

      pdfWindow.location.replace(url);

      // Release the temporary browser URL
      // after allowing time for the PDF to load.
      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 60000);

    } catch (error) {

      pdfWindow.close();

      if (error.status === 401 || error.status === 403) {
        logout();
        return;
      }

      showToast(error.message, 'error');

    } finally {

      setViewingId(null);

    }

  }

  // Index or retry indexing a saved document

async function handleIndex(document) {

  if (
    indexInProgress.current ||
    deleteInProgress.current ||
    uploadInProgress.current ||
    loading
  ) {
    return;
  }

  if (
    !['extracted', 'indexing_failed']
      .includes(document.status)
  ) {
    return;
  }

  indexInProgress.current = true;

  setIndexingId(document.id);

  try {

    const updatedDocument = await indexDocument(
      document.id,
      token
    );

    setDocuments(previous =>
      previous.map(item =>
        item.id === updatedDocument.id
          ? updatedDocument
          : item
      )
    );

    if (updatedDocument.status === 'ready') {

      showToast(
        'Your document is ready for AI retrieval!',
        'success'
      );

    } else {

      showToast(
        'Indexing could not be completed. Please try again.',
        'error'
      );

    }

  } catch (error) {

    if (
      error.status === 401 ||
      error.status === 403
    ) {
      logout();
      return;
    }

    showToast(
      error.message || 'Unable to index your document.',
      'error'
    );

  } finally {

    indexInProgress.current = false;

    setIndexingId(null);

  }

}


  // Delete the selected document

  async function handleDelete() {

    if (
  !selectedDocument ||
  deleteInProgress.current ||
  indexInProgress.current ||
  uploadInProgress.current
) {
  return;
}

    deleteInProgress.current = true;

    setDeleting(true);

    try {

      await deleteDocument(
        selectedDocument.id,
        token
      );

      setDocuments(previous =>
        previous.filter(
          document =>
            document.id !== selectedDocument.id
        )
      );

      setSelectedDocument(null);

      showToast(
        'Document deleted successfully.',
        'success'
      );

    } catch (error) {

      if (error.status === 401 || error.status === 403) {
        logout();
        return;
      }

      showToast(error.message, 'error');

    } finally {

      deleteInProgress.current = false;

      setDeleting(false);

    }

  }


  return (

    <div className="knowledge-library">

      {/* Hero */}

      <section className="library-hero">

        <div>

          <span className="library-eyebrow">
            YOUR PERSONAL KNOWLEDGE BASE
          </span>

          <h1>Your knowledge. Amplified.</h1>

          <p>
            Bring your own study materials into
            your AI learning experience.
          </p>

        </div>

        <div
          className="library-hero-art"
          aria-hidden="true"
        >
          <Library size={68} strokeWidth={1.3} />
        </div>

      </section>


      {/* Upload area */}

      <section
        className={
          `library-upload ${dragging ? 'dragging' : ''}`
        }

        onDragOver={event => {

          event.preventDefault();

          if (
  !uploading &&
  !loading &&
  indexingId === null &&
  !deleting
) {
  setDragging(true);
}

        }}

        onDragLeave={() => setDragging(false)}

        onDrop={handleDrop}
      >

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFileChange}
          hidden
         disabled={
  uploading ||
  loading ||
  indexingId !== null ||
  deleting
}
        />


        {uploading ? (

          <AILoader
  title="Preparing your study material"
  message="Uploading your PDF, extracting text and creating searchable AI embeddings. This may take a moment."
/>

        ) : (

          <>

            <div className="library-upload-icon">
              <UploadCloud size={36} strokeWidth={1.5} />
            </div>

            <h2>Upload your study materials</h2>

            <p>Drag and drop your PDF here</p>

            <Button
              disabled={
  loading ||
  indexingId !== null ||
  deleting
}
              onClick={() =>
                fileInputRef.current?.click()
              }
            >
              Browse files
            </Button>

            <small>
              PDF only · Maximum 10 MB · 200 pages
            </small>

          </>

        )}

        {uploadError && (

          <div
            className="library-error"
            role="alert"
          >
            <AlertCircle size={18} />
            <span>{uploadError}</span>
          </div>

        )}

      </section>


      {/* Documents heading */}

      <div className="library-list-heading">

        <div>

          <h2>Your documents</h2>

          <p>Manage your uploaded learning materials.</p>

        </div>

        {!loading && !loadError && (

          <span className="library-document-count">

            {documents.length}
            {' '}
            {documents.length === 1
              ? 'document'
              : 'documents'}

          </span>

        )}

      </div>


      {/* Loading state */}

      {loading && (

        <section className="library-empty">

          <AILoader
            title="Loading your library"
            message="Retrieving your saved study materials."
          />

        </section>

      )}


      {/* Error state */}

      {!loading && loadError && (

        <section className="library-empty">

          <AlertCircle size={32} />

          <h3>Unable to load documents</h3>

          <p>{loadError}</p>

          <Button
            onClick={() =>
              setRetryCount(previous => previous + 1)
            }
          >
            Try again
          </Button>

        </section>

      )}


      {/* Empty state */}

      {!loading &&
        !loadError &&
        documents.length === 0 && (

          <section className="library-empty">

            <BookOpen size={40} strokeWidth={1.4} />

            <h3>Your library is waiting</h3>

            <p>
              Upload your first PDF to begin building
              your personal knowledge base.
            </p>

          </section>

      )}


      {/* Document cards */}

      {!loading && !loadError && (

        <div className="library-document-grid">

          {documents.map(document => (

            <article
              className="library-document-card"
              key={document.id}
            >

              <div className="library-document-main">

                <div className="library-file-icon">
                  <FileText size={28} strokeWidth={1.6} />
                </div>

                <div className="library-file-details">

                  <h3>{document.filename}</h3>

                  <p>

                    {document.page_count}
                    {' '}
                    {document.page_count === 1
                      ? 'page'
                      : 'pages'}

                    {' · '}

                    {formatFileSize(document.file_size)}

                  </p>

                  <small>
                    Added {formatDate(document.created_at)}
                  </small>

                </div>

              </div>


              <div
  className={
    `library-status ${
      indexingId === document.id
        ? 'processing'
        : document.status
    }`
  }
  role="status"
>

  {indexingId === document.id ? (

    <>
      <LoaderCircle
        size={15}
        className="library-spin"
      />
      Indexing in progress
    </>

  ) : document.status === 'ready' ? (

    <>
      <CheckCircle2 size={15} />
      Ready for AI retrieval
    </>

  ) : document.status === 'extracted' ? (

    <>
      <Clock size={15} />
      Text extracted
    </>

  ) : document.status === 'indexing_failed' ? (

    <>
      <AlertCircle size={15} />
      Indexing failed
    </>

  ) : document.status === 'processing' ? (

    <>
      <LoaderCircle
        size={15}
        className="library-spin"
      />
      Processing
    </>

  ) : (

    <>
      <Clock size={15} />
      {document.status.replaceAll('_', ' ')}
    </>

  )}

</div>


{document.status === 'indexing_failed' &&
  indexingId !== document.id && (

    <p className="library-index-note">

      Your PDF is saved, but it is not yet
      available for AI retrieval. Retry indexing
      to make it searchable.

    </p>

)}


{document.status === 'extracted' &&
  indexingId !== document.id && (

    <p className="library-index-note">

      Text extraction is complete.
      Index this document to use it in AI lessons.

    </p>

)}

              <div className="library-card-actions">

  <Button
    variant="ghost"
    disabled={viewingId !== null}
    onClick={() => handleView(document)}
  >
    <Eye size={17} />

    {viewingId === document.id
      ? 'Opening...'
      : 'View PDF'}

  </Button>

  {/* Index or retry indexing */}

  {(
    document.status === 'extracted' ||
    document.status === 'indexing_failed'
  ) && (

    <Button
      variant="secondary"
      className="library-index-button"
      disabled={
        indexingId !== null ||
        uploading ||
        deleting
      }
      onClick={() => handleIndex(document)}
    >

      {indexingId === document.id ? (

        <>
          <LoaderCircle
            size={16}
            className="library-spin"
          />
          Indexing...
        </>

      ) : (

        <>
          <RefreshCw size={16} />

          {document.status === 'indexing_failed'
            ? 'Retry indexing'
            : 'Index document'}
        </>

      )}

    </Button>

  )}

  <button
    type="button"
    className="library-delete-button"
    disabled={
      deleting ||
      uploading ||
      indexingId !== null
    }
    onClick={() => setSelectedDocument(document)}
  >
    <Trash2 size={17} />
    Delete
  </button>

</div>

            </article>

          ))}

        </div>

      )}


      {/* Privacy information */}

      <section className="library-privacy">

        <ShieldCheck size={23} />

        <div>
<strong>Your study materials and privacy</strong>

<p>
  Your uploaded documents are accessible through
  your authenticated account. Relevant text excerpts
  may be sent to our AI providers when generating
  document-based lessons. Avoid uploading confidential
  or sensitive information.
</p>

        </div>

      </section>


      {/* Custom delete confirmation */}

      <ConfirmModal

        open={Boolean(selectedDocument)}

        title="Delete document?"

        message={
          deleting
            ? 'Deleting your document. Please wait.'
            : `Are you sure you want to delete "${
                selectedDocument?.filename || ''
              }"? This action cannot be undone.`
        }

        confirmText={deleting ? 'Deleting...' : 'Delete'}

        onCancel={() => {

          if (!deleting) {
            setSelectedDocument(null);
          }

        }}

        onConfirm={handleDelete}

      />

    </div>

  );

}

export default KnowledgeLibrary;
