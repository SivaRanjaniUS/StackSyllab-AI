import {
  BookOpen,
  Target,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  HelpCircle,
  Briefcase,
  ChevronDown,
  Database,
  Library,
  FileText,
  Info,
  ClipboardCheck,
  ArrowRight,
} from 'lucide-react';

import { useNavigate } from 'react-router-dom';

import Button from '../ui/Button';
import CodeExample from './CodeExample';

import './LessonReader.css';


function QuestionGroup({ title, questions, icon: Icon }) {

  if (!questions?.length) return null;

  return (
    <section className="lesson-reader-section">

      <h2 className="lesson-section-heading">
        <Icon size={22} />
        {title}
      </h2>

      <div className="lesson-question-list">

        {questions.map((item, index) => (
          <details
            key={index}
            className="lesson-question"
          >
            <summary>
              <span>{index + 1}. {item.question}</span>
              <ChevronDown size={18} />
            </summary>

            <div className="lesson-answer">
              <strong>Answer</strong>
              <p>{item.answer}</p>
            </div>
          </details>
        ))}

      </div>

    </section>
  );
}


function LessonReader({ result }) {

  const navigate = useNavigate();

  const lesson = result.lesson;

  const retrieval = result.retrieval_metadata;

  const knowledgeSource =
    retrieval?.knowledge_source || 'ai_only';

  const ragUsed =
    retrieval?.rag_used === true;

  const sources =
    retrieval?.sources || [];

  const knowledgeLabel = ragUsed
    ? knowledgeSource === 'documents_only'
      ? 'Study materials focused'
      : 'Study materials + AI knowledge'
    : 'AI knowledge';


  // Navigate to Quiz Centre with the saved lesson

  function handlePractiseLesson() {

    navigate('/quiz-centre', {
      state: {
        sourceLesson: {
          id: result.id,
          subject: result.subject,
          topic: result.topic,
          title: lesson.title,
        },
      },
    });

  }


  return (
    <article className="lesson-reader">

      {/* Lesson introduction */}

      <header className="lesson-reader-header">

        <div className="lesson-saved-status">
          <Database size={16} />
          Saved to My Learning
        </div>

        <h1>{lesson.title}</h1>

        <div className="lesson-reader-tags">

          <span>{result.subject}</span>
          <span>{result.skill_level}</span>

          <span>
            {result.content_type.replaceAll('_', ' ')}
          </span>

          {result.personalized && (
            <span className="lesson-personalized-tag">
              Personalized
            </span>
          )}

          <span
            className={
              `lesson-knowledge-tag ${
                ragUsed ? 'rag-active' : ''
              }`
            }
          >

            {ragUsed
              ? <Library size={14} />
              : <Info size={14} />
            }

            {knowledgeLabel}

          </span>

        </div>

        <p className="lesson-introduction">
          {lesson.introduction}
        </p>

      </header>


      {/* Learning objectives */}

      <section className="lesson-objectives">

        <h2 className="lesson-section-heading">
          <Target size={22} />
          Learning objectives
        </h2>

        <ul>
          {lesson.learning_objectives.map((item, index) => (
            <li key={index}>
              <CheckCircle2 size={17} />
              <span>{item}</span>
            </li>
          ))}
        </ul>

      </section>


      {/* Main learning content */}

      {lesson.sections.map((section, index) => (
        <section
          className="lesson-reader-section"
          key={index}
        >

          <h2 className="lesson-section-heading">

            <span className="lesson-section-number">
              {String(index + 1).padStart(2, '0')}
            </span>

            {section.heading}

          </h2>

          <p className="lesson-section-content">
            {section.content}
          </p>

          {section.code_examples?.map((example, codeIndex) => (
            <CodeExample
              key={codeIndex}
              example={example}
            />
          ))}

        </section>
      ))}


      {/* Common mistakes */}

      {lesson.common_mistakes?.length > 0 && (
        <section className="lesson-mistakes">

          <h2 className="lesson-section-heading">
            <AlertTriangle size={22} />
            Common mistakes
          </h2>

          <ul>
            {lesson.common_mistakes.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>

        </section>
      )}


      {/* Key takeaways */}

      <section className="lesson-takeaways">

        <h2 className="lesson-section-heading">
          <Lightbulb size={22} />
          Key takeaways
        </h2>

        <ul>
          {lesson.key_takeaways.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>

      </section>


      {/* Self-check questions */}

      <QuestionGroup
        title="Check your understanding"
        questions={lesson.self_check_questions}
        icon={HelpCircle}
      />


      {/* Interview questions */}

      <QuestionGroup
        title="Interview preparation"
        questions={lesson.interview_questions}
        icon={Briefcase}
      />


      {/* Study material references */}

      {ragUsed && sources.length > 0 && (

        <section className="lesson-sources">

          <h2 className="lesson-section-heading">

            <Library size={22} />

            Study materials referenced

          </h2>

          <p className="lesson-sources-description">

            The following study materials were supplied
            to the AI while generating this lesson.

          </p>

          <div className="lesson-source-list">

            {sources.map(source => (

              <div
                className="lesson-source-item"
                key={`${source.document_id}-${source.page}`}
              >

                <div className="lesson-source-icon">

                  <FileText size={22} />

                </div>

                <div className="lesson-source-details">

                  <strong>{source.filename}</strong>

                  <span>Page {source.page}</span>

                </div>

              </div>

            ))}

          </div>

          <div className="lesson-source-disclaimer">

            <Info size={17} />

            <p>
              These references identify materials supplied
              during generation. Individual claims have not
              been independently verified.
            </p>

          </div>

        </section>

      )}


      {/* Automatic mode without relevant documents */}

      {knowledgeSource === 'automatic' && !ragUsed && (

        <div className="lesson-source-notice">

          <Info size={19} />

          <p>
            No relevant uploaded study materials were found
            for this topic. This lesson was generated using
            general AI knowledge.
          </p>

        </div>

      )}


      {/* Practise this lesson */}

      {Number.isInteger(result.id) && result.id > 0 && (

        <section className="lesson-practice-card">

          <div className="lesson-practice-content">

            <div className="lesson-practice-icon">

              <ClipboardCheck size={30} />

            </div>

            <div>

              <h2>Ready to test your understanding?</h2>

              <p>
                Put what you've just learned into practice
                with a quiz based on this lesson.
              </p>

            </div>

          </div>

          <Button onClick={handlePractiseLesson}>

            <ClipboardCheck size={18} />

            Practise this lesson

            <ArrowRight size={18} />

          </Button>

        </section>

      )}


      {/* End of lesson */}

      <footer className="lesson-reader-footer">

        <BookOpen size={20} />

        <div>

          <strong>Keep learning. Keep growing.</strong>

          <p>You can revisit this saved lesson later.</p>

        </div>

      </footer>

    </article>
  );

}

export default LessonReader;