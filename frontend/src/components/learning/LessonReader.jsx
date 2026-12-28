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
} from 'lucide-react';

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

  const lesson = result.lesson;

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