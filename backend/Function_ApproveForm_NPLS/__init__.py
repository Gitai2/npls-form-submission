import logging
import azure.functions as func
import pymssql
import os
import json

def main(req: func.HttpRequest) -> func.HttpResponse:
    logging.info("🟢 Function_ApproveForm_NPLS triggered")

    try:
        req_body = req.get_json()
        form_id = int(req_body.get("formID"))
        status = req_body.get("status")

        if not form_id or not status:
            return func.HttpResponse("Missing formID or status", status_code=400)

        conn = pymssql.connect(
            server=os.environ["SQL_SERVER"],
            user=os.environ["SQL_USER"],
            password=os.environ["SQL_PASSWORD"],
            database=os.environ["SQL_DATABASE"]
        )
        cursor = conn.cursor()

        cursor.callproc("sp_ApproveForm_NPLS", (form_id, status))
        conn.commit()

        logging.info(f"✅ Form {form_id} approved with status '{status}'")
        return func.HttpResponse("Form status updated", status_code=200)

    except Exception as e:
        logging.error(f"❌ Error: {str(e)}")
        return func.HttpResponse(f"Error: {str(e)}", status_code=500)
