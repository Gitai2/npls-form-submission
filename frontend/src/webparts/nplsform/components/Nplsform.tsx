import * as React from 'react';
import { IQuestion } from './IQuestion';
import {
  TextField,
  PrimaryButton,
  DefaultButton,
  Stack,
  Dropdown
} from '@fluentui/react';
import { Checkbox } from '@fluentui/react/lib/Checkbox';

const NplsForm: React.FC = () => {
  const [groupedQuestions, setGroupedQuestions] = React.useState<{ [section: string]: IQuestion[] }>({});
  const [sectionTitles, setSectionTitles] = React.useState<string[]>([]);
  const [currentSectionIndex, setCurrentSectionIndex] = React.useState(0);
  const [answers, setAnswers] = React.useState<{
    [key: string]: { answerText?: string; attachmentUrl?: string; filename?: string }
  }>({});
  const [saving, setSaving] = React.useState(false);
  const [formId, setFormId] = React.useState<string>('');
  const questionnaireId = 'qnr_001';

  React.useEffect(() => {
    const fetchQuestions = async () => {
      try {
        const res = await fetch(`https://function-getquestions-npls.azurewebsites.net/api/Function_GetQuestions_NPLS?code=Am4_QZ5mnJfPCEI3r3rxA-rnGAvc3WkcTPxe1En8YIyBAzFuNHzPyw==&questionnaireid=${questionnaireId}`);
        if (!res.ok) throw new Error(`Failed to fetch questions: ${res.statusText}`);
        const data = await res.json();

        const grouped: { [section: string]: IQuestion[] } = {};
        data.sections.forEach((section: { sectionName: string, questions: IQuestion[] }) => {
          grouped[section.sectionName] = section.questions;
        });

        setGroupedQuestions(grouped);
        setSectionTitles(Object.keys(grouped));
      } catch (error) {
        console.error('❌ Error loading questions:', error);
        alert('Failed to load form. Please try again.');
      }
    };

    const generateFormId = () => setFormId(`FORM_${Date.now()}`);

    fetchQuestions();
    generateFormId();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, questionId: string) => {
    const file = e.target.files?.[0];
    if (!file || !formId) return;

    try {
      const sasRes = await fetch(
        `https://function-getquestions-npls.azurewebsites.net/api/Function_GenerateSASURL_NPLS?formId=${formId}&questionId=${questionId}&filename=${encodeURIComponent(file.name)}&code=ffPeHRrlb0xFBXZepcGHrBlAVyBvbVUvR-SSRaJPHyawAzFukjFdJw==`
      );
      if (!sasRes.ok) throw new Error(`Failed to get SAS URL: ${sasRes.statusText}`);

      const sasUrl = await sasRes.text();

      const uploadRes = await fetch(sasUrl, { method: 'PUT', body: file });
      if (!uploadRes.ok) throw new Error(`Upload failed: ${uploadRes.statusText}`);

      setAnswers(prev => ({
        ...prev,
        [questionId]: {
          ...prev[questionId],
          attachmentUrl: sasUrl.split('?')[0],
          filename: file.name
        }
      }));
    } catch (err) {
      console.error(`❌ Upload failed for ${questionId}:`, err);
      alert(`Upload failed for ${questionId}`);
    }
  };

  const renderQuestionInput = (q: IQuestion) => {
    const currentValue = answers[q.questionID]?.answerText || '';
    const onChange = (val: string | string[]) => {
      setAnswers(prev => ({
        ...prev,
        [q.questionID]: {
          ...prev[q.questionID],
          answerText: Array.isArray(val) ? val.join(';') : val
        }
      }));
    };

    const choices = q.choices?.split(';').filter(c => c && c !== '..') || [];

    switch (q.answerType?.toLowerCase()) {
      case 'text':
        return <TextField label={q.questionText} value={currentValue} onChange={(_, val) => onChange(val || '')} />;
      case 'number':
        return <TextField label={q.questionText} type="number" value={currentValue} onChange={(_, val) => onChange(val || '')} />;
      case 'choice':
        return (
          <Dropdown
            label={q.questionText}
            selectedKey={currentValue}
            options={choices.map(c => ({ key: c, text: c }))}
            onChange={(_, opt) => onChange(opt?.key as string)}
          />
        );
      case 'multichoice':
        return (
          <>
            <label>{q.questionText}</label>
            {choices.map(choice => (
              <Checkbox
                key={choice}
                label={choice}
                checked={currentValue.split(';').includes(choice)}
                onChange={(_, checked) => {
                  const prev = currentValue.split(';').filter(Boolean);
                  const updated = checked ? [...prev, choice] : prev.filter(c => c !== choice);
                  onChange(updated);
                }}
              />
            ))}
          </>
        );
      default:
        return <TextField label={q.questionText} value={currentValue} onChange={(_, val) => onChange(val || '')} />;
    }
  };

  const handleSubmit = async () => {
    setSaving(true);
    const payload = {
      formid_npls: formId,
      questionnaireid: questionnaireId,
      useremail_npls: 'user@domain.com',
      answers: Object.entries(answers).map(([questionId, val]) => ({
        questionid_npls: questionId,
        answertext_npls: val.answerText || '',
        attachmenturl_npls: val.attachmentUrl || ''
      }))
    };

    try {
      const res = await fetch('https://function-getquestions-npls.azurewebsites.net/api/Function_SaveAnswers_NPLS?code=Am4_QZ5mnJfPCEI3r3rxA-rnGAvc3WkcTPxe1En8YIyBAzFuNHzPyw==', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText);
      }

      alert(`✅ Form submitted! Form ID: ${formId}`);
    } catch (err) {
      console.error("❌ Submission error:", err);
      alert("❌ Submission failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h2>NPLS Form</h2>
      {sectionTitles.length > 0 && (
        <div>
          <h3>Section: {sectionTitles[currentSectionIndex]}</h3>
          {groupedQuestions[sectionTitles[currentSectionIndex]]?.map(q => (
            <div key={q.questionID} style={{ marginBottom: '1em' }}>
              {renderQuestionInput(q)}
              {q.needsAttachment && (
                <>
                  <input type="file" onChange={(e) => handleFileUpload(e, q.questionID)} />
                  {answers[q.questionID]?.filename && (
                    <div>📎 Uploaded: {answers[q.questionID].filename}</div>
                  )}
                </>
              )}
            </div>
          ))}

          <Stack horizontal tokens={{ childrenGap: 10 }}>
            <DefaultButton
              disabled={currentSectionIndex === 0 || saving}
              onClick={() => setCurrentSectionIndex(i => i - 1)}
            >
              Previous
            </DefaultButton>

            <PrimaryButton
              disabled={saving}
              onClick={() => {
                if (currentSectionIndex < sectionTitles.length - 1) {
                  setCurrentSectionIndex(i => i + 1);
                } else {
                  handleSubmit();
                }
              }}
            >
              {saving ? 'Saving...' : currentSectionIndex < sectionTitles.length - 1 ? 'Next' : 'Submit'}
            </PrimaryButton>
          </Stack>
        </div>
      )}
    </div>
  );
};

export default NplsForm;