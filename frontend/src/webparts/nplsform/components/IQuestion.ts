export interface IQuestion {
  section_npls: string;               // optional, not used directly
  questionID: string;                 // maps to cra99_questionid or cra99_npls_setup01id
  questionText: string;              // maps to cra99_questionname
  answerType: string;                // maps to cra99_questiontype (or FormattedValue)
  isRequired: boolean;               // parsed from cra99_required
  needsAttachment: boolean;          // parsed from cra99_attachmentrequired
  choices: string;                   // maps to cra99_choices (as comma-delimited string)
  dependencyAnswer: string | null;   // maps to cra99_questiondependentvalue
}
