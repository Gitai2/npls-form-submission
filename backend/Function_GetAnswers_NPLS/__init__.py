import logging
import azure.functions as func
import pymssql
import os
import json

def main(req: func.HttpRequest) -> func.HttpResponse:
    logging.info("📥 Function_GetAnswers_NPLS triggered")

    try:
        req_body = req.get_json()
        questionnaire_id = req_body.get("QuestionnaireID")

        print(f"📌 DEBUG: QuestionnaireID = {questionnaire_id}")
        logging.info(f"🟡 Received QuestionnaireID: {questionnaire_id}")

        if not questionnaire_id:
            return func.HttpResponse(
                "Missing QuestionnaireID in request body.",
                status_code=400
            )

        conn = pymssql.connect(
            server=os.environ["SQL_SERVER"],
            user=os.environ["SQL_USER"],
            password=os.environ["SQL_PASSWORD"],
            database=os.environ["SQL_DATABASE"]
        )
        cursor = conn.cursor(as_dict=True)

        print("✅ Connected to SQL. Calling stored procedure...")
        logging.info("✅ Connected to SQL. Calling stored procedure...")

        cursor.callproc('sp_GetAnswers_NPLS', [questionnaire_id])
        results = cursor.fetchall()

        print(f"✅ Results: {results}")
        logging.info("✅ Stored procedure executed successfully")

        return func.HttpResponse(
            json.dumps(results, default=str),
            status_code=200,
            mimetype="application/json"
        )

    except Exception as e:
        import traceback
        tb = traceback.format_exc()
        error_message = f"❌ EXCEPTION OCCURRED:\n{str(e)}\n\nTRACEBACK:\n{tb}"
        print(error_message)
        logging.error(error_message)
        return func.HttpResponse(error_message, status_code=500, mimetype="text/plain")
