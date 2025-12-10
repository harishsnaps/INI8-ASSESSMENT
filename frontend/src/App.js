import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import './App.css';

const API_URL = 'http://localhost:5000/documents';

function App() {
  const [files, setFiles] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchDocuments();
  }, [])

  const fetchDocuments = async () => {
    try {
      const res = await axios.get(API_URL);
      setDocuments(res.data);
    } catch (error) {
      console.error("Error fetching documents:", error);
    }
  }

  const handleFileChange = (e) => {
    setFiles(e.target.files[0]);
    setMessage('');
  }

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!files) {
      setMessage('Please select a file to upload.');
      return;
    }
    const formData = new FormData();
    formData.append('file', files);

    try {
      await axios.post(`${API_URL}/upload`, formData)
      setMessage('File uploaded successfully.');
      setFiles(null);
      document.getElementById('fileInput').value = null;
      fetchDocuments();
    } catch (error) {
      setMessage('Error uploading file.');
      console.error("Upload error:", error);
    }
  }

  const handleDownload = async (id, filename) => {
    try {
      const res = await axios.get(`${API_URL}/${id}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (error) {
      console.error("Download error:", error);
      alert('Error downloading file.');
    }
  }

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API_URL}/${id}`);
      setMessage('File deleted successfully.');
      fetchDocuments();
    } catch (error) {
      console.error("Delete error:", error);
      alert('Error deleting file.');
    }
  }

  return (
    <div className='App'>
      <h1>DOCUMENTS MANAGEMENT</h1>
      <div className='uploadSection'>
        <h3>UPLOAD MEDICAL RECORD(PDF)</h3>
        <input
          id="fileInput"
          type='file'
          accept='.pdf'
          onChange={handleFileChange}
        />
        <button onClick={handleUpload}>Upload</button>
        {message && <p style={{color:message.includes('ERROR')?'red':'green', marginTop:'10px'}}>{message}</p>}
      </div>
      <h3>UPLOAD DOCUMENTS</h3>
      {documents.length === 0 ? (
        <p>No documents uploaded yet.</p>
      ) : (
        <ul className='fileList'>
          {documents.map((doc) => (
            <li key={doc.id} className='fileItem'>
              <div className='fileInfo'>
                <span>{doc.filename}</span>
                <br />
                <small style={{color:'#666'}}>
                  {(doc.filesize / 1024).toFixed(2)} KB · {new Date(doc.created_at).toLocaleString()}
                </small>
              </div>
              <div className='actions'>
                <button className='download-btn' onClick={() => handleDownload(doc.id, doc.filename)}>Download</button>
                <button className='delete-btn' onClick={() => handleDelete(doc.id)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default App;