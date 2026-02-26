// src/services/googleDrive.js

class GoogleDriveService {
    constructor() {
      this.tokenClient = null;
      this.accessToken = null;
      this.isInitialized = false;
    }
  
    // Initialize the Google API client
    async initialize(clientId) {
      return new Promise((resolve) => {
        gapi.load('client', async () => {
          await gapi.client.init({
            apiKey: 'YOUR_API_KEY', // Get this from Google Cloud Console
            discoveryDocs: ['https://www.googleapis.com/discovery/v1/apis/drive/v3/rest'],
          });
          
          this.tokenClient = google.accounts.oauth2.initTokenClient({
            client_id: clientId,
            scope: 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.readonly',
            callback: (tokenResponse) => {
              this.accessToken = tokenResponse.access_token;
              gapi.client.setToken({ access_token: this.accessToken });
              this.isInitialized = true;
              resolve();
            },
          });
        });
      });
    }
  
    // Sign in and get authorization
    async signIn() {
      return new Promise((resolve) => {
        this.tokenClient.requestAccessToken({ prompt: 'consent' });
        // Check periodically for token
        const checkToken = setInterval(() => {
          if (this.isInitialized) {
            clearInterval(checkToken);
            resolve();
          }
        }, 100);
      });
    }
  
    // Check if user is signed in
    isSignedIn() {
      return this.isInitialized && gapi.client.getToken() !== null;
    }
  
    // Get file content
    async getFileContent(fileId) {
      try {
        // For Google Docs files, export as plain text
        const response = await gapi.client.drive.files.export({
          fileId: fileId,
          mimeType: 'text/plain',
        });
        return response.body;
      } catch (error) {
        console.error('Error getting file content:', error);
        throw error;
      }
    }
  
    // Update file content
    async updateFileContent(fileId, content, mimeType = 'text/plain') {
      try {
        // First, get the file metadata to check if it's a Google Doc
        const metadata = await gapi.client.drive.files.get({
          fileId: fileId,
          fields: 'mimeType,name'
        });
  
        const fileMimeType = metadata.result.mimeType;
        
        // If it's a Google Doc, we need to update differently
        if (fileMimeType === 'application/vnd.google-apps.document') {
          // For Google Docs, we need to use a different approach
          // We'll create a new blob and update the file
          const blob = new Blob([content], { type: 'text/plain' });
          const formData = new FormData();
          formData.append('metadata', new Blob([JSON.stringify({})], { type: 'application/json' }));
          formData.append('file', blob);
  
          const response = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=multipart`, {
            method: 'PATCH',
            headers: new Headers({
              Authorization: 'Bearer ' + this.accessToken,
            }),
            body: formData,
          });
  
          return await response.json();
        } else {
          // For regular files, use the standard update
          const blob = new Blob([content], { type: mimeType });
          const metadata = {
            name: metadata.result.name,
            mimeType: mimeType
          };
  
          const formData = new FormData();
          formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
          formData.append('file', blob);
  
          const response = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=multipart`, {
            method: 'PATCH',
            headers: new Headers({
              Authorization: 'Bearer ' + this.accessToken,
            }),
            body: formData,
          });
  
          return await response.json();
        }
      } catch (error) {
        console.error('Error updating file:', error);
        throw error;
      }
    }
  
    // Sign out
    signOut() {
      this.accessToken = null;
      this.isInitialized = false;
      gapi.client.setToken(null);
    }
  }
  
  export default new GoogleDriveService();