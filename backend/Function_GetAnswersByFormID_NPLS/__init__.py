import logging
import azure.functions as func
import pymssql
import os
import json

def main(req: func.HttpRequest) -> func.HttpResponse:
    logging.info("🟢 Function_GetAnswersByFormID_NPLS triggered")

    form_id = req.params.get("formId")
    if not form_id:
        return func.HttpResponse("❌ Missing formId in query string.", status_code=400)

    try:
        # Connect to SQL Server
        conn = pymssql.connect(
            server=os.environ["SQL_SERVER"],
            user=os.environ["SQL_USER"],
            password=os.environ["SQL_PASSWORD"],
            database=os.environ["SQL_DATABASE"]
        )
        cursor = conn.cursor(as_dict=True)

        # Call stored procedure
        cursor.callproc("sp_GetAnswersByFormID_NPLS", (form_id,))
        results = [row for row in cursor]

        return func.HttpResponse(
            body=json.dumps({"answers": results}),
            mimetype="application/json",
            status_code=200
        )

    except Exception as e:
        logging.error(f"❌ SQL error: {str(e)}")
        return func.HttpResponse("❌ Internal Server Error", status_code=500)

    finally:
        if 'conn' in locals():
            conn.close()
