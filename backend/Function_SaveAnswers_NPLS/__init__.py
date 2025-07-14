import logging
import azure.functions as func
import pymssql
import os
import json

def main(req: func.HttpRequest) -> func.HttpResponse:
    logging.info("🔵 Function_SaveAnswers_NPLS triggered")

    try:
        req_body = req.get_json()

        form_id = req_body.get("formid_npls")
        user_email = req_body.get("useremail_npls", "").lower()
        is_draft = req_body.get("isdraft_npls", False)
        answers = req_body.get("answers", [])

        if not user_email or not form_id or not answers:
            return func.HttpResponse("Missing userEmail, formID, or answers.", status_code=400)

        answers_json = json.dumps(answers)

        conn = pymssql.connect(
            server=os.environ["SQL_SERVER"],
            user=os.environ["SQL_USER"],
            password=os.environ["SQL_PASSWORD"],
            database=os.environ["SQL_DATABASE"]
        )
        cursor = conn.cursor()

        cursor.callproc('sp_SaveAnswers_NPLS', (
            form_id,
            user_email,
            is_draft,
            answers_json
        ))

        conn.commit()
        cursor.close()
        conn.close()

        return func.HttpResponse("✅ Answers saved.", status_code=200)

    except Exception as e:
        logging.exception("❌ Error")
        return func.HttpResponse(f"Error: {str(e)}", status_code=500)
