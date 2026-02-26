import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./FileList.css"; // We'll create this CSS file

const FileList = () => {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    axios
      .get("http://127.0.0.1:8000/api/v1/file-links/")
      .then((response) => {
        setFiles(response.data);
        setLoading(false);
      })
      .catch((error) => {
        console.error("Error fetching files:", error);
        setLoading(false);
      });
  }, []);

  const handleCardClick = (fileId) => {
    navigate(`/files/${fileId}`);
  };

  const getFileIcon = (fileLink) => {
    if (fileLink.includes('document')) return '📄';
    if (fileLink.includes('spreadsheets')) return '📊';
    if (fileLink.includes('presentation')) return '📽️';
    if (fileLink.includes('drawings')) return '🎨';
    return '📁';
  };


   // ✅ ADD THIS MISSING FUNCTION
   const getFileType = (url) => {
    if (!url) return 'unknown';
    if (url.includes('document')) return 'document';
    if (url.includes('spreadsheets')) return 'spreadsheet';
    if (url.includes('presentation')) return 'presentation';
    if (url.includes('drawings')) return 'drawing';
    return 'unknown';
  };


  // ✅ ADD THIS MISSING FUNCTION (if you're using it)
  const getPreviewLink = (url) => {
    if (!url) return "";
    
    const patterns = [
      /\/d\/(.*?)\//,
      /\/d\/(.*?)$/,
      /id=(.*?)(&|$)/,
      /file\/d\/(.*?)\//
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) {
        const fileId = match[1].split('/')[0].split('?')[0];
        return `https://docs.google.com/document/d/${fileId}/preview`;
      }
    }
    return url;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loader"></div>
        <p>Loading your documents...</p>
      </div>
    );
  }

  return (
    <div className="file-list-container">
      <div className="header">
        <h2>My Documents</h2>
        <p className="file-count">{files.length} document{files.length !== 1 ? 's' : ''}</p>
      </div>

      {files.length === 0 ? (
        <div className="empty-state">
          <p>No documents available</p>
        </div>
      ) : (
        <div className="grid-container">
          {/* // In FileList.jsx - inside the map function where you render each card */}
          {files.map((file) => {
            const fileType = getFileType(file.file_link);
            const previewUrl = getPreviewLink(file.file_link);
            
            return (
              <div 
                key={file.id} 
                className="file-card"
                onClick={() => handleCardClick(file.id)}
              >
                <div className="file-icon">
                  {getFileIcon(file.file_link)}
                  {/* ADD THE EDIT BADGE HERE - only show for documents */}
                  {file.file_link && file.file_link.includes('document') && (
                    <span className="editable-badge" title="Editable">✏️</span>
                  )}
                </div>
                
                <div className="file-content">
                  <h3 className="file-title">{file.title}</h3>
                  <p className="file-description">
                    {file.description || "No description available"}
                  </p>
                  
                  <div className="file-meta">
                    <span className="file-date">
                      Updated: {formatDate(file.updated_at)}
                    </span>
                  </div>
                </div>
                
                <div className="file-footer">
                  <span className="view-link">Click to view →</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default FileList;