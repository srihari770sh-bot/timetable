import React, { useEffect, useMemo, useRef, useState } from 'react';
import { HiOutlineFolder, HiOutlineDocumentText, HiOutlinePlus, HiOutlineTrash, HiOutlinePencilSquare, HiOutlineArrowDownTray, HiOutlineShare, HiOutlineMagnifyingGlass, HiOutlineXMark, HiOutlineExclamationTriangle, HiOutlineFolderArrowDown, HiOutlineDocumentDuplicate, HiOutlineArrowRight, HiOutlineChevronRight, HiOutlineArrowLeft, HiOutlineClock } from 'react-icons/hi2';
import { zipSync } from 'fflate';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { downloadBlob, generateId } from '../utils/helpers';
import { putDocumentBlob, getDocumentBlob, deleteDocumentBlob } from '../utils/documentStorage';
import './DocumentOrganizer.css';

const SEMESTERS = Array.from({ length: 8 }, (_, i) => `Semester ${i + 1}`);
const ACADEMIC_CATEGORIES = ['Class Notes', 'Assignments', 'Previous Question Papers', 'Important Questions', 'Lab Manuals', 'Presentations', 'Reference Books', 'Other Documents'];
const PERSONAL_CATEGORIES = ['Personal Certificates', 'Educational Certificates', 'Identity Documents', 'Resume and CV', 'Internship Certificates', 'Project Documents', 'Experience Certificates', 'Financial Documents', 'Other Documents'];
const EMERGENCY_CATEGORIES = ['Emergency Contacts', 'Medical Reports', 'Insurance Documents', 'Identity Documents', 'Travel Documents', 'Important Certificates', 'Other Emergency Files'];

const makeFolders = (names) => names.map(name => ({ id: generateId(), name }));
const getMimeType = (name = '') => ({
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  csv: 'text/csv',
  txt: 'text/plain'
}[name.split('.').pop().toLowerCase()] || 'application/octet-stream');

export default function DocumentOrganizer({ toast }) {
  const [activeSection, setActiveSection] = useState('semester');
  const [semester, setSemester] = useState('Semester 1');
  const [subjects, setSubjects] = useLocalStorage('sp_document_subjects', {});
  const [personalFolders, setPersonalFolders] = useLocalStorage('sp_personal_folders', makeFolders(PERSONAL_CATEGORIES));
  const [emergencyFolders, setEmergencyFolders] = useLocalStorage('sp_emergency_folders', makeFolders(EMERGENCY_CATEGORIES));
  const [documents, setDocuments] = useLocalStorage('sp_documents', []);
  const [subjectNames, setSubjectNames] = useLocalStorage('sp_document_subject_names', {});
  const [recentlyDeleted, setRecentlyDeleted] = useLocalStorage('sp_recently_deleted_documents', []);
  const [recentlyDeletedFolders, setRecentlyDeletedFolders] = useLocalStorage('sp_recently_deleted_folders', []);
  const [organizerHistory, setOrganizerHistory] = useLocalStorage('sp_document_history', []);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('date');
  const [selectedFolder, setSelectedFolder] = useState('');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('');
  const [uploadDialog, setUploadDialog] = useState(false);
  const [uploadAsFolder, setUploadAsFolder] = useState(false);
  const [uploadSubject, setUploadSubject] = useState('');
  const [uploadFolderId, setUploadFolderId] = useState('');
  const [newSubjectName, setNewSubjectName] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [preview, setPreview] = useState(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [pin, setPin] = useLocalStorage('sp_personal_pin', '');
  const [personalUnlocked, setPersonalUnlocked] = useState(!pin);
  const [pinEntry, setPinEntry] = useState('');
  const fileRef = useRef(null);
  const folderRef = useRef(null);

  useEffect(() => {
    if (activeSection === 'personal' && pin && !personalUnlocked) setPinEntry('');
  }, [activeSection, pin, personalUnlocked]);

  const academicFolders = useMemo(() => {
    const existing = subjects[semester];
    if (existing) return existing;
    return makeFolders(ACADEMIC_CATEGORIES);
  }, [subjects, semester]);

  const saveAcademicFolders = (folders) => setSubjects({ ...subjects, [semester]: folders });

  useEffect(() => {
    if (subjects[semester]) return;
    setSubjects(previous => previous[semester] ? previous : { ...previous, [semester]: academicFolders });
    setDocuments(previous => previous.map(doc => {
      if (doc.section !== 'semester' || (doc.semester && doc.semester !== semester)) return doc;
      const matchingFolder = academicFolders.find(folder =>
        folder.name.toLowerCase() === (doc.category || '').toLowerCase()
      );
      if (!matchingFolder || doc.folderId === matchingFolder.id) return doc;
      return {
        ...doc,
        semester,
        folderId: matchingFolder.id,
        category: matchingFolder.name
      };
    }));
  }, [subjects, semester, academicFolders, setSubjects, setDocuments]);

  const folders = activeSection === 'semester'
    ? academicFolders
    : activeSection === 'personal'
      ? personalFolders
      : emergencyFolders;

  const visibleDocuments = documents
    .filter(d => d.section === activeSection)
    .filter(d => activeSection !== 'semester' || !d.semester || d.semester === semester)
    .filter(d => !selectedFolder || d.folderId === selectedFolder)
    .filter(d => !selectedSubjectFilter || d.subject === selectedSubjectFilter)
    .filter(d => (d.name || '').toLowerCase().includes(query.toLowerCase()) || d.description?.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => sort === 'name'
      ? a.name.localeCompare(b.name)
      : sort === 'size'
        ? b.size - a.size
        : new Date(b.uploadedAt) - new Date(a.uploadedAt));

  const openUpload = (asFolder = false) => {
    setUploadSubject(subjectNames[semester]?.[0] || '');
    setUploadFolderId(selectedFolder || folders[0]?.id || '');
    setUploadAsFolder(asFolder);
    setUploadDialog(true);
  };

  const recordOrganizerActivity = (type, name) => {
    setOrganizerHistory(prev => [{
      id: generateId(),
      type,
      name,
      timestamp: new Date().toISOString()
    }, ...prev].slice(0, 200));
  };

  const addSubject = () => {
    const name = newSubjectName.trim();
    if (!name) {
      toast?.error('Enter a subject name first');
      return;
    }
    const current = subjectNames[semester] || [];
    if (current.some(subject => subject.toLowerCase() === name.toLowerCase())) {
      toast?.error('That subject already exists');
      return;
    }
    setSubjectNames({ ...subjectNames, [semester]: [...current, name] });
    setUploadSubject(name);
    setNewSubjectName('');
    toast?.success(`Subject "${name}" added`);
  };

  const handleFiles = async (files, event) => {
    if (!files?.length) return;
    let storedCount = 0;
    for (const file of files) {
      if (!file.name || file.size === 0) {
        toast?.error(`Cannot upload an empty or unnamed file: ${file.name || 'unknown file'}`);
        continue;
      }
      const duplicate = documents.find(d =>
        d.section === activeSection &&
        d.folderId === (uploadFolderId || selectedFolder || folders[0]?.id) &&
        d.name === file.name &&
        d.size === file.size
      );
      if (duplicate && !window.confirm(`A file named "${file.name}" with the same size already exists. Upload anyway?`)) continue;

      const id = generateId();
      try {
        await putDocumentBlob(id, file);
        const folderId = uploadFolderId || selectedFolder || folders[0]?.id;
        const relativePath = file.webkitRelativePath || '';
        const record = {
          id,
          name: file.name,
          originalName: file.name,
          type: file.type || getMimeType(file.name),
          size: file.size,
          uploadedAt: new Date().toISOString(),
          section: activeSection,
          folderId,
          semester: activeSection === 'semester' ? semester : null,
          subject: activeSection === 'semester' ? uploadSubject.trim() : '',
          category: folders.find(f => f.id === folderId)?.name || 'Other',
          description: '',
          important: false,
          pinned: false,
          relativePath,
          folderPath: relativePath.split('/').slice(0, -1).join('/')
        };
        setDocuments(prev => [...prev, record]);
        recordOrganizerActivity('Uploaded document', file.name);
        storedCount++;
      } catch (err) {
        toast?.error(`Could not store ${file.name}: ${err.message}`);
      }
    }
    setUploadDialog(false);
    event.target.value = '';
    if (storedCount) toast?.success(`${storedCount} document${storedCount === 1 ? '' : 's'} uploaded`);
    else toast?.error('No files were uploaded');
  };

  const onFileInput = (event) => handleFiles(Array.from(event.target.files || []), event);

  const renameDocument = (doc) => {
    const name = window.prompt('Rename document', doc.name);
    if (!name?.trim()) return;
    setDocuments(documents.map(d => d.id === doc.id ? { ...d, name: name.trim(), originalName: name.trim() } : d));
    recordOrganizerActivity('Renamed document', `${doc.name} → ${name.trim()}`);
  };

  const moveDocument = (doc) => {
    const choices = folders.map((folder, index) => `${index + 1}. ${folder.name}`).join('\n');
    const answer = window.prompt(`Move "${doc.name}" to:\n${choices}`);
    const index = Number(answer) - 1;
    if (!Number.isInteger(index) || !folders[index]) return;
    setDocuments(documents.map(d => d.id === doc.id ? { ...d, folderId: folders[index].id, category: folders[index].name } : d));
    toast?.success('Document moved');
  };

  const copyDocument = async (doc) => {
    const blob = await getDocumentBlob(doc.id);
    if (!blob) { toast?.error('The source file is missing'); return; }
    const copyId = generateId();
    await putDocumentBlob(copyId, blob);
    setDocuments([...documents, { ...doc, id: copyId, name: `${doc.name} (copy)`, originalName: `${doc.originalName || doc.name} (copy)`, uploadedAt: new Date().toISOString(), pinned: false }]);
    toast?.success('Document copied');
  };

  const deleteDocument = async (doc) => {
    if (!window.confirm(`Delete "${doc.name}"?`)) return;
    setRecentlyDeleted([{ ...doc, deletedAt: new Date().toISOString() }, ...recentlyDeleted]);
    setDocuments(documents.filter(d => d.id !== doc.id));
    recordOrganizerActivity('Deleted document', doc.name);
    toast?.success('Document moved to Recently Deleted');
  };

  const previewDocument = async (doc) => {
    const blob = await getDocumentBlob(doc.id);
    if (!blob) { toast?.error('The stored file is missing or unavailable'); return; }
    const url = URL.createObjectURL(blob);
    const extension = doc.name.split('.').pop().toLowerCase();
    const isPreviewable = doc.type.startsWith('image/') || doc.type === 'application/pdf' || ['txt', 'csv'].includes(extension);
    if (!isPreviewable) {
      const link = document.createElement('a');
      link.href = url;
      link.download = doc.originalName || doc.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      toast?.info('Downloaded to open with an app on this device');
      return;
    }
    setPreview({ doc, url, blob });
  };

  const downloadDocument = async (doc) => {
    const blob = await getDocumentBlob(doc.id);
    if (!blob) { toast?.error('The stored file is missing or unavailable'); return; }
    downloadBlob(blob, doc.originalName || doc.name);
  };

  const shareDocument = async (doc) => {
    const blob = await getDocumentBlob(doc.id);
    if (!blob) { toast?.error('The stored file is missing or unavailable'); return; }
    const file = new File([blob], doc.originalName || doc.name, { type: doc.type });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ title: doc.name, files: [file] }).catch(() => {});
    } else {
      const text = `WhatsApp sharing requires a local file attachment. Download "${doc.name}" first, then attach it in WhatsApp.`;
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    }
  };

  const addFolder = () => {
    const name = newFolderName.trim();
    if (!name) {
      toast?.error('Enter a folder name first');
      return;
    }
    if (folders.some(folder => folder.name.toLowerCase() === name.toLowerCase())) {
      toast?.error('A folder with that name already exists');
      return;
    }
    const folder = { id: generateId(), name };
    if (activeSection === 'semester') saveAcademicFolders([...academicFolders, folder]);
    if (activeSection === 'personal') setPersonalFolders([...personalFolders, folder]);
    if (activeSection === 'emergency') setEmergencyFolders([...emergencyFolders, folder]);
    recordOrganizerActivity('Created folder', name);
    setNewFolderName('');
    toast?.success(`Folder "${name}" created`);
  };

  const renameFolder = (folder) => {
    const name = window.prompt('Folder name', folder.name);
    if (!name?.trim()) return;
    const update = list => list.map(f => f.id === folder.id ? { ...f, name: name.trim() } : f);
    if (activeSection === 'semester') saveAcademicFolders(update(academicFolders));
    if (activeSection === 'personal') setPersonalFolders(update(personalFolders));
    if (activeSection === 'emergency') setEmergencyFolders(update(emergencyFolders));
    recordOrganizerActivity('Renamed folder', `${folder.name} → ${name.trim()}`);
  };

  const deleteFolder = (folder) => {
    if (!window.confirm(`Delete folder "${folder.name}" and keep its documents ungrouped?`)) return;
    setRecentlyDeletedFolders([{ ...folder, section: activeSection, semester: activeSection === 'semester' ? semester : null, deletedAt: new Date().toISOString() }, ...recentlyDeletedFolders]);
    if (activeSection === 'semester') saveAcademicFolders(academicFolders.filter(f => f.id !== folder.id));
    if (activeSection === 'personal') setPersonalFolders(personalFolders.filter(f => f.id !== folder.id));
    if (activeSection === 'emergency') setEmergencyFolders(emergencyFolders.filter(f => f.id !== folder.id));
    recordOrganizerActivity('Deleted folder', folder.name);
    if (selectedFolder === folder.id) setSelectedFolder('');
    toast?.success(`Folder "${folder.name}" moved to Recently Deleted`);
  };

  const restoreDeletedDocument = (doc) => {
    const { deletedAt, ...restored } = doc;
    setDocuments([...documents, restored]);
    setRecentlyDeleted(recentlyDeleted.filter(item => item.id !== doc.id));
    recordOrganizerActivity('Restored document', doc.name);
  };

  const permanentlyDeleteDocument = async (doc) => {
    if (!window.confirm(`Permanently delete "${doc.name}"? This cannot be undone.`)) return;
    try {
      await deleteDocumentBlob(doc.id);
      setRecentlyDeleted(recentlyDeleted.filter(item => item.id !== doc.id));
      recordOrganizerActivity('Permanently deleted document', doc.name);
    } catch (error) {
      toast?.error(`Could not permanently delete ${doc.name}: ${error.message}`);
    }
  };

  const restoreDeletedFolder = (folder) => {
    const { deletedAt, section, semester: deletedSemester, ...restored } = folder;
    if (section === 'semester') {
      const semesterFolders = subjects[deletedSemester] || makeFolders(ACADEMIC_CATEGORIES);
      setSubjects({ ...subjects, [deletedSemester]: [...semesterFolders, restored] });
    } else if (section === 'personal') {
      setPersonalFolders([...personalFolders, restored]);
    } else {
      setEmergencyFolders([...emergencyFolders, restored]);
    }
    setRecentlyDeletedFolders(recentlyDeletedFolders.filter(item => item.id !== folder.id));
    recordOrganizerActivity('Restored folder', folder.name);
  };

  const permanentlyDeleteFolder = (folder) => {
    if (!window.confirm(`Permanently delete "${folder.name}" from Recently Deleted?`)) return;
    setRecentlyDeletedFolders(recentlyDeletedFolders.filter(item => item.id !== folder.id));
    recordOrganizerActivity('Permanently deleted folder', folder.name);
  };

  const downloadZip = async (folderId = null) => {
    const items = documents.filter(d => d.section === activeSection && (!folderId || d.folderId === folderId));
    if (!items.length) { toast?.error('No documents to download'); return; }
    const zip = {};
    for (const doc of items) {
      const blob = await getDocumentBlob(doc.id);
      if (blob) zip[doc.relativePath || doc.originalName || doc.name] = new Uint8Array(await blob.arrayBuffer());
    }
    const zipped = zipSync(zip);
    downloadBlob(new Blob([zipped], { type: 'application/zip' }), `${activeSection}-${folderId ? 'folder' : 'documents'}.zip`);
  };

  const setPrivacyPin = () => {
    const next = window.prompt('Set a convenience PIN (4 or more characters). This is not encryption.');
    if (!next) return;
    setPin(next);
    setPersonalUnlocked(true);
  };

  const unlockPersonal = () => {
    if (pinEntry === pin) setPersonalUnlocked(true);
    else toast?.error('Incorrect PIN');
  };

  if (activeSection === 'personal' && pin && !personalUnlocked) {
    return (
      <div className="document-page">
        <div className="document-lock card">
          <HiOutlineExclamationTriangle />
          <h2>Personal Document Privacy Lock</h2>
          <p>This is a convenience lock, not secure authentication or encryption. Stored files may remain accessible to anyone with device access.</p>
          <input type="password" value={pinEntry} onChange={e => setPinEntry(e.target.value)} placeholder="Enter PIN" />
          <button className="btn btn-primary" onClick={unlockPersonal}>Unlock</button>
        </div>
      </div>
    );
  }

  return (
    <div className="document-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Document Organizer</h1>
          <p className="page-subtitle">Organize academic, personal and emergency documents locally</p>
        </div>
        <button className="btn btn-primary" onClick={() => openUpload()}><HiOutlinePlus /> Upload Files</button>
      </div>

      <div className="document-tabs">
        <button className={activeSection === 'semester' ? 'active' : ''} onClick={() => { setActiveSection('semester'); setSelectedFolder(''); setSelectedSubjectFilter(''); }}>Semester Documents</button>
        <button className={activeSection === 'personal' ? 'active' : ''} onClick={() => { setActiveSection('personal'); setSelectedFolder(''); setSelectedSubjectFilter(''); }}>Personal Documents</button>
        <button className={activeSection === 'emergency' ? 'active emergency' : ''} onClick={() => { setActiveSection('emergency'); setSelectedFolder(''); setSelectedSubjectFilter(''); }}>Emergency Access</button>
      </div>

      {activeSection === 'emergency' && (
        <div className="emergency-warning">
          <HiOutlineExclamationTriangle />
          <div><strong>Emergency documents are stored only on this browser and device.</strong><span> They are not public or synchronized. Export a backup and protect your device.</span></div>
          <button className="btn btn-secondary" onClick={() => downloadZip()}>Export All</button>
        </div>
      )}

      {activeSection === 'semester' && (
        <div className="semester-picker">
          {SEMESTERS.map(s => <button key={s} className={semester === s ? 'active' : ''} onClick={() => { setSemester(s); setSelectedFolder(''); setSelectedSubjectFilter(''); }}>{s}</button>)}
        </div>
      )}

      {activeSection === 'personal' && (
        <div className="privacy-tools">
          <span>Convenience privacy lock</span>
          <button className="btn btn-secondary btn-sm" onClick={setPrivacyPin}>{pin ? 'Change PIN' : 'Set PIN'}</button>
        </div>
      )}

      <div className="document-toolbar">
        <div className="topbar-search">
          <HiOutlineMagnifyingGlass className="topbar-search-icon" />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search documents..." />
        </div>
        <select value={sort} onChange={e => setSort(e.target.value)}>
          <option value="date">Newest first</option>
          <option value="name">Name</option>
          <option value="size">File size</option>
        </select>
        {activeSection === 'semester' && <button className="btn btn-secondary" onClick={() => downloadZip()}><HiOutlineFolderArrowDown /> Download Semester ZIP</button>}
      </div>

      {selectedFolder && (
        <div className="folder-breadcrumb">
          <button className="btn btn-ghost" onClick={() => { setSelectedFolder(''); setSelectedSubjectFilter(''); }}><HiOutlineArrowLeft /> All folders</button>
          <HiOutlineChevronRight />
          <strong>{folders.find(folder => folder.id === selectedFolder)?.name || 'Folder'}</strong>
          {activeSection === 'semester' && (
            <select aria-label="Filter by subject" value={selectedSubjectFilter} onChange={e => setSelectedSubjectFilter(e.target.value)}>
              <option value="">All subjects</option>
              {(subjectNames[semester] || [...new Set(documents.filter(d => d.section === 'semester' && d.semester === semester && d.subject).map(d => d.subject))]).map(subject => <option key={subject}>{subject}</option>)}
            </select>
          )}
        </div>
      )}

      {!selectedFolder && <div className="folder-row">
        {folders.map(folder => (
          <div role="button" tabIndex={0} key={folder.id} className="folder-card" onClick={() => setSelectedFolder(folder.id)} onKeyDown={e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) setSelectedFolder(folder.id); }} aria-label={`Open ${folder.name} folder`}>
            <HiOutlineFolder />
            <strong>{folder.name}</strong>
            <span>{documents.filter(d => d.section === activeSection && d.folderId === folder.id).length} files</span>
            <div className="folder-actions">
              <button type="button" title="Rename folder" aria-label="Rename folder" onClick={e => { e.stopPropagation(); renameFolder(folder); }}><HiOutlinePencilSquare /></button>
              <button type="button" title="Download folder" aria-label="Download folder" onClick={e => { e.stopPropagation(); downloadZip(folder.id); }}><HiOutlineArrowDownTray /></button>
              <button type="button" title="Delete folder" aria-label="Delete folder" onClick={e => { e.stopPropagation(); deleteFolder(folder); }}><HiOutlineTrash /></button>
            </div>
          </div>
        ))}
      </div>}

      {!selectedFolder && <div className="add-folder-row">
        <input value={newFolderName} onChange={e => setNewFolderName(e.target.value)} placeholder="New folder name" onKeyDown={e => e.key === 'Enter' && addFolder()} />
        <button type="button" className="btn btn-secondary" onClick={addFolder}><HiOutlinePlus /> Add Folder</button>
      </div>}

      <div className="upload-drop">
        <HiOutlineFolder />
        <strong>{selectedFolder ? `Upload into ${folders.find(folder => folder.id === selectedFolder)?.name || 'folder'}` : 'Choose files or folders to upload'}</strong>
        <span>PDF, Word, Excel, PowerPoint, images and other files</span>
        <input ref={fileRef} type="file" multiple accept="*/*" onChange={onFileInput} style={{ display: 'none' }} />
        <input ref={folderRef} type="file" webkitdirectory="" multiple onChange={onFileInput} style={{ display: 'none' }} />
        <button type="button" className="btn btn-secondary btn-sm" onClick={openUpload}>Choose Files</button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => openUpload(true)}>Choose Folder</button>
      </div>

      <div className="document-list card">
        {visibleDocuments.length === 0 ? (
          <div className="empty-state">
            <HiOutlineDocumentText />
            <h3>No documents found</h3>
            <p>Upload files to begin organizing this section.</p>
          </div>
        ) : visibleDocuments.map(doc => (
          <div className="document-row" key={doc.id}>
            <div className="document-icon"><HiOutlineDocumentText /></div>
            <button className="document-name" onClick={() => previewDocument(doc)}>
              <strong>{doc.originalName || doc.name}</strong>
              <span>{[doc.subject, doc.category].filter(Boolean).join(' · ')} · {(doc.size / 1024 / 1024).toFixed(2)} MB · {new Date(doc.uploadedAt).toLocaleDateString()}</span>
            </button>
            <div className="document-actions">
              <button className="btn btn-icon" title="Preview" onClick={() => previewDocument(doc)}><HiOutlineDocumentText /></button>
              <button className="btn btn-icon" title="Download" onClick={() => downloadDocument(doc)}><HiOutlineArrowDownTray /></button>
              <button className="btn btn-icon" title="Share or WhatsApp" onClick={() => shareDocument(doc)}><HiOutlineShare /></button>
              <button className="btn btn-icon" title="Rename" onClick={() => renameDocument(doc)}><HiOutlinePencilSquare /></button>
              <button className="btn btn-icon" title="Move" onClick={() => moveDocument(doc)}><HiOutlineArrowRight /></button>
              <button className="btn btn-icon" title="Copy" onClick={() => copyDocument(doc)}><HiOutlineDocumentDuplicate /></button>
              <button className="btn btn-icon" title="Delete" onClick={() => deleteDocument(doc)}><HiOutlineTrash /></button>
            </div>
          </div>
        ))}
      </div>

      {preview && (
        <div className="modal-overlay" onClick={() => { URL.revokeObjectURL(preview.url); setPreview(null); }}>
          <div className="document-preview-modal modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{preview.doc.name}</h2>
              <button className="btn btn-icon" onClick={() => { URL.revokeObjectURL(preview.url); setPreview(null); }}><HiOutlineXMark /></button>
            </div>
            {preview.doc.type.startsWith('image/') ? (
              <img src={preview.url} alt={preview.doc.name} className="preview-image" />
            ) : preview.doc.type === 'application/pdf' ? (
              <iframe src={preview.url} title={preview.doc.name} className="preview-frame" />
            ) : ['txt', 'csv'].includes(preview.doc.name.split('.').pop().toLowerCase()) ? (
              <iframe src={preview.url} title={preview.doc.name} className="preview-frame" />
            ) : (
              <div className="preview-unsupported">
                <HiOutlineDocumentText />
                <p>Browser preview is not supported for this file type.</p>
                <button className="btn btn-primary" onClick={() => downloadDocument(preview.doc)}>Download to open</button>
              </div>
            )}
          </div>
        </div>
      )}

      {uploadDialog && (
              <div className="modal-overlay" onClick={() => setUploadDialog(false)}>
                <div className="modal document-upload-modal" onClick={e => e.stopPropagation()}>
                  <div className="modal-header">
                    <h2>Choose where to save files</h2>
                    <button type="button" className="btn btn-icon" onClick={() => setUploadDialog(false)} aria-label="Close"><HiOutlineXMark /></button>
                  </div>
                  <div className="modal-body">
                    {activeSection === 'semester' && (
                      <>
                        <div className="form-group">
                          <label htmlFor="document-upload-semester">Semester</label>
                          <select id="document-upload-semester" value={semester} onChange={e => { setSemester(e.target.value); setSelectedFolder(''); setSelectedSubjectFilter(''); setUploadFolderId(''); }}>
                            {SEMESTERS.map(item => <option key={item}>{item}</option>)}
                          </select>
                        </div>
                        <div className="form-group subject-entry">
                          <label htmlFor="document-upload-subject">Subject</label>
                          <input id="document-upload-subject" list="organizer-subject-options" value={uploadSubject} onChange={e => setUploadSubject(e.target.value)} placeholder="Choose or type a subject" />
                          <datalist id="organizer-subject-options">{(subjectNames[semester] || []).map(subject => <option key={subject} value={subject} />)}</datalist>
                          <div className="add-folder-row">
                            <input value={newSubjectName} onChange={e => setNewSubjectName(e.target.value)} placeholder="Add a subject" />
                            <button type="button" className="btn btn-secondary" onClick={addSubject}><HiOutlinePlus /> Add Subject</button>
                          </div>
                        </div>
                      </>
                    )}
                    <div className="form-group">
                      <label htmlFor="document-upload-category">Category / Folder</label>
                      <select id="document-upload-category" value={uploadFolderId} onChange={e => setUploadFolderId(e.target.value)}>
                        <option value="">Choose category</option>
                        {folders.map(folder => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
                      </select>
                    </div>
                    <p className="upload-storage-note">Files are stored in this browser on this device. Large files may be limited by available browser storage.</p>
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={() => setUploadDialog(false)}>Cancel</button>
                    <button type="button" className="btn btn-primary" onClick={() => {
                      if (!uploadFolderId) {
                        toast?.error('Choose a category or folder first');
                        return;
                      }
                      if (activeSection === 'semester' && !uploadSubject.trim()) {
                        toast?.error('Choose or enter a subject first');
                        return;
                      }
                      setUploadDialog(false);
                      if (uploadAsFolder && 'webkitdirectory' in document.createElement('input')) {
                        folderRef.current?.click();
                      } else {
                        if (uploadAsFolder) toast?.info('Folder upload is not supported here. Select the files inside the folder instead.');
                        fileRef.current?.click();
                      }
                    }}><HiOutlinePlus /> Select Files</button>
                  </div>
                </div>
              </div>
      )}

      <section className="organizer-history card">
              <button type="button" className="btn btn-ghost" onClick={() => setShowHistory(!showHistory)}>
                <HiOutlineClock /> {showHistory ? 'Hide' : 'Show'} Organizer History
                <span className="tag">{organizerHistory.length + recentlyDeleted.length + recentlyDeletedFolders.length}</span>
              </button>
              {showHistory && (
                <div className="organizer-history-list">
                  {[...recentlyDeletedFolders.map(folder => ({ ...folder, itemType: 'folder' })), ...recentlyDeleted.map(doc => ({ ...doc, itemType: 'document' }))].map(item => (
                    <div className="organizer-history-item" key={`${item.itemType}-${item.id}`}>
                      <div><strong>{item.name}</strong><span>Deleted {item.itemType} · {new Date(item.deletedAt).toLocaleString()}</span></div>
                      <div className="document-actions">
                        {item.itemType === 'folder' ? (
                          <>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => restoreDeletedFolder(item)}>Restore</button>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => permanentlyDeleteFolder(item)}>Delete</button>
                          </>
                        ) : (
                          <>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => restoreDeletedDocument(item)}>Restore</button>
                            <button type="button" className="btn btn-danger btn-sm" onClick={() => permanentlyDeleteDocument(item)}>Delete</button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                  {organizerHistory.map(item => (
                    <div className="organizer-history-item" key={item.id}>
                      <div><strong>{item.name}</strong><span>{item.type} · {new Date(item.timestamp).toLocaleString()}</span></div>
                      <button type="button" className="btn btn-icon btn-sm" title="Remove history entry" onClick={() => setOrganizerHistory(organizerHistory.filter(entry => entry.id !== item.id))}><HiOutlineTrash /></button>
                    </div>
                  ))}
                  {organizerHistory.length === 0 && recentlyDeleted.length === 0 && recentlyDeletedFolders.length === 0 && <p>No organizer activity yet.</p>}
                </div>
              )}
      </section>
    </div>
  );
}
