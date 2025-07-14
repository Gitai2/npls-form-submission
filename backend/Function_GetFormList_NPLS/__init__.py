import logging
import azure.functions as func
import os
import pymssql
import json

def main(req: func.HttpRequest) -> func.HttpResponse:
    logging.info("🟢 Function_GetFormList_NPLS triggered")

    try:
        conn = pymssql.connect(
            server=os.environ["SQL_SERVER"],
            user=os.environ["SQL_USER"],
            password=os.environ["SQL_PASSWORD"],
            database=os.environ["SQL_DATABASE"]
        )
        cursor = conn.cursor(as_dict=True)
        cursor.execute("SELECT formid_npls, useremail_npls, submittedon_npls, status_npls FROM npls_forms ORDER BY submittedon_npls DESC")
        forms = list(cursor)

        return func.HttpResponse(
            json.dumps({"forms": forms}, default=str),
            status_code=200,
            mimetype="application/json"
        )

    except Exception as e:
        logging.error(f"❌ Error fetching forms: {e}")
        return func.HttpResponse("Internal Server Error", status_code=500)
