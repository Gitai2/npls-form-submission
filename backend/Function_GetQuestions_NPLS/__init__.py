import logging
import azure.functions as func
import os
import requests
import json

def main(req: func.HttpRequest) -> func.HttpResponse:
    logging.info("🟢 Function_GetQuestions_NPLS triggered")

    try:
        questionnaire_id = req.params.get("questionnaireid")
        if not questionnaire_id:
            return func.HttpResponse("Missing questionnaireid", status_code=400)

        # 🔐 Auth via client credentials
        tenant_id = os.environ["TENANT_ID"]
        client_id = os.environ["CLIENT_ID"]
        client_secret = os.environ["CLIENT_SECRET"]
        dataverse_url = os.environ["DATAVERSE_URL"]

        token_url = f"https://login.microsoftonline.com/{tenant_id}/oauth2/v2.0/token"
        token_data = {
            "grant_type": "client_credentials",
            "client_id": client_id,
            "client_secret": client_secret,
            "scope": f"{dataverse_url}/.default"
        }

        token_response = requests.post(token_url, data=token_data)
        access_token = token_response.json().get("access_token")

        if not access_token:
            return func.HttpResponse("Failed to obtain token", status_code=500)

        # 🌐 Query Dataverse
        headers = {
            "Authorization": f"Bearer {access_token}",
            "Accept": "application/json",
            "Prefer": 'odata.include-annotations="*"'
        }

        table_name = "cra99_npls_setup01s"  # plural name!
        select_fields = ",".join([
            "cra99_npls_setup01id",
            "cra99_questionid",
            "cra99_questionname",
            "cra99_questiontype",
            "cra99_attachmentrequired",
            "cra99_choices",
            "cra99_questiondependentvalue",
            "cra99_sectionname",
            "cra99_sectionid",
            "cra99_required",
            "cra99_questionnaireid"
        ])

        filter_query = f"?$select={select_fields}&$filter=cra99_questionnaireid eq '{questionnaire_id}'"
        url = f"{dataverse_url}/api/data/v9.2/{table_name}{filter_query}"

        logging.info(f"📡 Dataverse URL: {url}")
        response = requests.get(url, headers=headers)

        if response.status_code != 200:
            logging.error(f"❌ Dataverse error {response.status_code}: {response.text}")
            return func.HttpResponse("Dataverse query failed", status_code=500)

        rows = response.json().get("value", [])
        logging.info(f"✅ Retrieved {len(rows)} questions")

        # Group by section (ID + name)
        grouped = {}
        for row in rows:
            section_id = row.get("cra99_sectionid") or "default"
            section_name = row.get("cra99_sectionname") or "General"
            section_key = (section_id, section_name)

            question = {
                "questionID": row.get("cra99_questionid") or row.get("cra99_npls_setup01id"),
                "questionText": row.get("cra99_questionname") or "",
                "answerType": row.get("cra99_questiontype") or "text",
                "isRequired": bool(row.get("cra99_required", False)),
                "needsAttachment": str(row.get("cra99_attachmentrequired", "")).strip().lower() in ["yes", "y", "true", "1"],
                "choices": row.get("cra99_choices") or "",
                "dependencyAnswer": row.get("cra99_questiondependentvalue") or "",
                "section_npls": section_name  # optional, may be used for debugging
            }

            if section_key not in grouped:
                grouped[section_key] = []
            grouped[section_key].append(question)

        result = {
            "sections": [
                {
                    "sectionID": sid,
                    "sectionName": sname,
                    "questions": grouped[(sid, sname)]
                }
                for (sid, sname) in grouped
            ]
        }

        return func.HttpResponse(
            json.dumps(result),
            status_code=200,
            mimetype="application/json"
        )

    except Exception as e:
        logging.exception("💥 Unhandled exception")
        return func.HttpResponse("Internal Server Error", status_code=500)
