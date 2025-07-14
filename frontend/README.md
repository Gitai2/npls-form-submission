# NPLS Form Submission Project

This project is part of the NPLS system, allowing managers to review and approve form submissions from Sales Engineers.

## 📦 Structure

- **frontend/**: SPFx React UI for managers
- **backend/**: Azure Functions (not included here)
- **.env**: API keys for connecting to Azure backend

## 🔧 How to Run (Local)

```bash
cd frontend
nvm use 16.15.1   # Make sure you're using Node 16.x
npm install
gulp serve
