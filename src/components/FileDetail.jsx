// src/components/FileDetail.jsx
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import googleDriveService from "../services/googleDrive";
import "./FileDetail.css";

const FileDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [fileContent, setFileContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);

  // Google Drive API config - replace with your values
  const CLIENT_ID = "YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com";

  useEffect(() => {
    fetchFileDetails();
    checkAuthStatus();
  }, [id]);

  const checkAuthStatus = async () => {
    try {
      await googleDriveService.initialize(CLIENT_ID);
      setIsAuthenticated(googleDriveService.isSignedIn());
    } catch (error) {
      console.error("Auth initialization error:", error);
    }
  };

  const handleSignIn = async () => {
    try {
      setShowAuthPrompt(false);
      await googleDriveService.signIn();
      setIsAuthenticated(true);
      
      // If we're already viewing a file, fetch its content
      if (file) {
        await fetchFileContent(file.file_link);
      }
    } catch (error) {
      console.error("Sign in error:", error);
      setError("Failed to sign in to Google Drive");
    }
  };

  const fetchFileDetails = async () => {
    try {
      const response = await axios.get(`http://127.0.0.1:8000/api/v1/file-links/${id}/`);
      setFile(response.data);
      
      // If authenticated, fetch the actual file content
      if (isAuthenticated) {
        await fetchFileContent(response.data.file_link);
      }
    } catch (error) {
      console.error("Error fetching file:", error);
      setError("Failed to load document");
    } finally {
      setLoading(false);
    }
  };

  const fetchFileContent = async (fileLink) => {
    try {
      const fileId = extractFileId(fileLink);
      if (fileId) {
        const content = await googleDriveService.getFileContent(fileId);
        setFileContent(content);
      }
    } catch (error) {
      console.error("Error fetching file content:", error);
      // Don't set error state here, as the metadata still loaded
    }
  };

  const extractFileId = (url) => {
    const patterns = [
      /\/d\/(.*?)\//,
      /\/d\/(.*?)$/,
      /id=(.*?)(&|$)/,
      /file\/d\/(.*?)\//
    ];
    
    for (const pattern of patterns) {
      const match = url?.match(pattern);
      if (match && match[1]) {
        return match[1].split('/')[0].split('?')[0];
      }
    }
    return null;
  };

  const getPreviewLink = (url) => {
    const fileId = extractFileId(url);
    if (fileId) {
      return `https://docs.google.com/document/d/${fileId}/preview`;
    }
    return url;
  };

  const handleEdit = () => {
    if (!isAuthenticated) {
      setShowAuthPrompt(true);
      return;
    }
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    // Revert to original content
    fetchFileContent(file.file_link);
  };

  const handleSave = async () => {
    if (!isAuthenticated) {
      setShowAuthPrompt(true);
      return;
    }

    setSaving(true);
    try {
      const fileId = extractFileId(file.file_link);
      if (fileId) {
        await googleDriveService.updateFileContent(fileId, fileContent);
        
        // Update the file's updated_at in your backend
        await axios.patch(`http://127.0.0.1:8000/api/v1/file-links/${id}/`, {
          updated_at: new Date().toISOString()
        });
        
        setIsEditing(false);
        alert("File saved successfully!");
      }
    } catch (error) {
      console.error("Error saving file:", error);
      alert("Failed to save file. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleContentChange = (e) => {
    setFileContent(e.target.value);
  };

  if (loading) {
    return (
      <div className="detail-loading">
        <div className="loader"></div>
        <p>Loading document...</p>
      </div>
    );
  }

  if (error || !file) {
    return (
      <div className="error-container">
        <h2>Error</h2>
        <p>{error || "Document not found"}</p>
        <button onClick={() => navigate("/")} className="back-button">
          ← Back to Documents
        </button>
      </div>
    );
  }

  return (
    <div className="detail-container">
      <button onClick={() => navigate("/")} className="back-button">
        ← Back to Documents
      </button>

      {showAuthPrompt && (
        <div className="auth-prompt">
          <p>You need to sign in to Google Drive to edit this document</p>
          <button onClick={handleSignIn} className="auth-button">
            Sign in with Google
          </button>
          <button onClick={() => setShowAuthPrompt(false)} className="cancel-button">
            Cancel
          </button>
        </div>
      )}

      <div className="detail-header">
        <h1>{file.title}</h1>
        <p className="detail-description">{file.description}</p>
        <div className="detail-meta">
          <span>Created: {new Date(file.created_at).toLocaleDateString()}</span>
          <span>Updated: {new Date(file.updated_at).toLocaleDateString()}</span>
        </div>
        {!isEditing && (
          <button onClick={handleEdit} className="edit-button">
            ✏️ Edit Document
          </button>
        )}
      </div>

      <div className="detail-content">
        {isEditing ? (
          <div className="editor-container">
            <div className="editor-toolbar">
              <button onClick={handleSave} disabled={saving} className="save-button">
                {saving ? "Saving..." : "💾 Save"}
              </button>
              <button onClick={handleCancelEdit} className="cancel-button">
                Cancel
              </button>
            </div>
            <textarea
              value={fileContent}
              onChange={handleContentChange}
              className="document-editor"
              placeholder="Loading document content..."
            />
          </div>
        ) : (
          <>
            {file.file_link.includes('document') ? (
              <div className="document-viewer">
                <iframe
                  src={getPreviewLink(file.file_link)}
                  title={file.title}
                  className="document-frame"
                  allow="autoplay"
                ></iframe>
              </div>
            ) : (
              <div className="unsupported-viewer">
                <p>Preview not available for this file type</p>
                <a
                  href={file.file_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="open-drive-button"
                >
                  Open in Google Drive
                </a>
              </div>
            )}
          </>
        )}
      </div>

      <div className="detail-footer">
        <a
          href={file.file_link}
          target="_blank"
          rel="noopener noreferrer"
          className="drive-link"
        >
          Open Original in Google Drive ↗
        </a>
      </div>
    </div>
  );
};

export default FileDetail;