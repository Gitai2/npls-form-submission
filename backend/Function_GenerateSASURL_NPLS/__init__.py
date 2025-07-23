import logging
import azure.functions as func
import os
from azure.storage.blob import BlobSasPermissions, generate_blob_sas
from datetime import datetime, timedelta
import urllib.parse

def main(req: func.HttpRequest) -> func.HttpResponse:
    logging.info("🟢 Function_GenerateSasUrl_NPLS triggered")

    try:
        form_id = req.params.get("formId")
        question_id = req.params.get("questionId")
        filename = req.params.get("filename")

        if not (form_id and question_id and filename):
            return func.HttpResponse("❌ Missing formId, questionId, or filename", status_code=400)

        container_name = os.environ.get("BLOB_CONTAINER")
        storage_conn = os.environ.get("AzureWebJobsStorage")

        if not container_name or not storage_conn:
            return func.HttpResponse("❌ Environment variables not set", status_code=500)

        # Construct blob name safely
        safe_filename = urllib.parse.quote(filename, safe='')  # fully encode
        blob_name = f"{form_id}_{question_id}_{safe_filename}"

        # Extract account credentials
        account_name, account_key = extract_account_credentials(storage_conn)
        if not account_name or not account_key:
            return func.HttpResponse("❌ Could not extract account credentials", status_code=500)

        # Generate SAS token
        sas_token = generate_blob_sas(
            account_name=account_name,
            container_name=container_name,
            blob_name=blob_name,
            account_key=account_key,
            permission=BlobSasPermissions(write=True, create=True),
            expiry=datetime.utcnow() + timedelta(minutes=15)
        )

        # Compose full URL
        blob_url = f"https://{account_name}.blob.core.windows.net/{container_name}/{blob_name}?{sas_token}"
        logging.info(f"✅ SAS URL created: {blob_url}")
        return func.HttpResponse(blob_url, status_code=200)

    except Exception as e:
        logging.error(f"❌ Exception in Function_GenerateSasUrl_NPLS: {str(e)}")
        return func.HttpResponse("❌ Error generating SAS URL", status_code=500)


def extract_account_credentials(conn_str: str):
    try:
        parts = dict(x.split("=", 1) for x in conn_str.split(";") if "=" in x)
        return parts.get("AccountName"), parts.get("AccountKey")
    except Exception as e:
        logging.error(f"❌ Failed to parse connection string: {e}")
        return None, None
