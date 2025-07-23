import * as React from 'react';
import { useEffect, useState } from 'react';
import { PrimaryButton, DefaultButton, Stack, DetailsList, IColumn, MessageBar, MessageBarType, Spinner } from '@fluentui/react';
// import { API_BASE_URL } from './config';
// import { API_KEY } from './config'; // Removed because API_KEY is not exported
import { API_BASE_URL } from '../../../config'; // Use named import since API_BASE_URL is a named export
const API_KEY = ''; // TODO: Replace with actual API key or import if available

interface IFormSummary {
  formid_npls: string;
  useremail_npls: string;
  submittedon_npls: string;
  status_npls: string;
}

interface IAnswer {
  questiontext_npls: string;
  answertext_npls: string;
  attachmenturl_npls?: string;
}

const ManagerDashboard: React.FC = () => {
  const [forms, setForms] = useState<IFormSummary[]>([]);
  const [selectedForm, setSelectedForm] = useState<IFormSummary | null>(null);
  const [answers, setAnswers] = useState<IAnswer[]>([]);
  const [error, setError] = useState<string>('');
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [loadingAnswers, setLoadingAnswers] = useState<boolean>(false);
  const [loadingForms, setLoadingForms] = useState<boolean>(false);

  const fetchForms = async () => {
    setRefreshing(true);
    setLoadingForms(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE_URL}/Function_GetFormList_NPLS?code=${API_KEY}`);
      if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
      const data = await res.json();
      setForms(data.forms || []);
    } catch (err: any) {
      setError(`Failed to load forms: ${err.message}`);
    } finally {
      setRefreshing(false);
      setLoadingForms(false);
    }
  };

  const fetchAnswers = async (formId: string) => {
    setLoadingAnswers(true);
    try {
      const res = await fetch(`${API_BASE_URL}/Function_GetAnswersByFormID_NPLS?formId=${formId}&code=${API_KEY}`);
      if (!res.ok) throw new Error(`Answers fetch failed: ${res.status}`);
      const data = await res.json();
      setAnswers(data.answers as IAnswer[] || []);
    } catch (err: any) {
      setError(`Failed to load answers: ${err.message}`);
    } finally {
      setLoadingAnswers(false);
    }
  };

  useEffect(() => {
    fetchForms();
  }, []);

  const getFormColumns = (): IColumn[] => [
    { key: 'formid', name: 'Form ID', fieldName: 'formid_npls', minWidth: 100 },
    { key: 'email', name: 'Submitted By', fieldName: 'useremail_npls', minWidth: 150 },
    { key: 'date', name: 'Submitted On', fieldName: 'submittedon_npls', minWidth: 150 },
    { key: 'status', name: 'Status', fieldName: 'status_npls', minWidth: 100 },
  ];

  const handleApprove = async (formId: string, approved: boolean) => {
    try {
      const res = await fetch(`${API_BASE_URL}/Function_SetFormStatus_NPLS?formId=${formId}&approved=${approved}&code=${API_KEY}`, {
        method: 'POST'
      });
      if (!res.ok) throw new Error(`Failed: ${res.statusText}`);
      alert(`✅ Form ${approved ? 'approved' : 'rejected'} successfully.`);
      fetchForms();
    } catch (err: any) {
      setError(`❌ Failed to update form: ${err.message}`);
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>Manager Dashboard</h2>

      {error && <MessageBar messageBarType={MessageBarType.error}>{error}</MessageBar>}

      <Stack horizontal horizontalAlign="space-between" style={{ marginBottom: 10 }}>
        <PrimaryButton text="Refresh List" onClick={fetchForms} disabled={refreshing} />
      </Stack>

      {loadingForms ? (
        <Spinner label="Loading forms..." />
      ) : (
        <DetailsList
          items={forms}
          columns={getFormColumns()}
          selectionMode={0}
          onItemInvoked={item => {
            setSelectedForm(item);
            fetchAnswers(item.formid_npls);
          }}
        />
      )}

      {selectedForm && (
        <div style={{ marginTop: 20 }}>
          <h3>Selected Form: {selectedForm.formid_npls}</h3>
          <Stack horizontal tokens={{ childrenGap: 10 }}>
            <PrimaryButton text="Approve" onClick={() => handleApprove(selectedForm.formid_npls, true)} />
            <DefaultButton text="Reject" onClick={() => handleApprove(selectedForm.formid_npls, false)} />
          </Stack>

          <h4 style={{ marginTop: 20 }}>Answers:</h4>
          {loadingAnswers ? (
            <Spinner label="Loading answers..." />
          ) : (
            <ul>
              {answers.map((ans, idx) => (
                <li key={idx}>
                  <strong>{ans.questiontext_npls}:</strong> {ans.answertext_npls}
                  {ans.attachmenturl_npls && (
                    <> — <a href={ans.attachmenturl_npls} target="_blank" rel="noreferrer">📎 Attachment</a></>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export default ManagerDashboard;
