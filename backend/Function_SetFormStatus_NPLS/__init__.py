import logging
import azure.functions as func
import os
import pymssql

def main(req: func.HttpRequest) -> func.HttpResponse:
    logging.info("🟢 Function_SetFormStatus_NPLS triggered")

    form_id = req.params.get("formId")
    approved = req.params.get("approved")

    if not form_id or approved is None:
        return func.HttpResponse("❌ Missing formId or approved parameter", status_code=400)

    try:
        status_value = 'Approved' if approved.lower() == 'true' else 'Rejected'

        conn = pymssql.connect(
            server=os.environ["SQL_SERVER"],
            user=os.environ["SQL_USER"],
            password=os.environ["SQL_PASSWORD"],
            database=os.environ["SQL_DATABASE"]
        )
        cursor = conn.cursor()
        cursor.callproc("sp_UpdateFormStatus_NPLS", (form_id, status_value))
        conn.commit()

        return func.HttpResponse(f"✅ Form {form_id} updated to {status_value}", status_code=200)

    except Exception as e:
        logging.error(f"❌ Error updating status: {e}")
        return func.HttpResponse("Internal Server Error", status_code=500)
