import { Link } from 'react-router-dom';
import { ageRange } from '../lib/format.js';

export default function CourseCard({ course }) {
  return (
    <div className="card course-card h-100" style={{ '--course-color': course.color }}>
      <div className="card-body d-flex flex-column">
        <div className="d-flex align-items-center gap-3 mb-3">
          <div className="course-icon" aria-hidden="true"><i className={`bi ${course.icon}`} /></div>
          <div>
            <h3 className="card-title mb-1">{course.name}</h3>
            <span className="badge rounded-pill text-bg-light border"><i className="bi bi-people-fill me-1" />{ageRange(course)}</span>
          </div>
        </div>
        <p className="text-secondary flex-grow-1">{course.short_description}</p>
        <div className="d-grid gap-2">
          <Link to={`/agendar?curso=${course.slug}`} className="btn btn-primary">
            <i className="bi bi-calendar-check me-1" /> Agendar uma aula experimental
          </Link>
          <Link to={`/cursos/${course.slug}`} className="btn btn-outline-secondary">
            Ver mais detalhes <i className="bi bi-arrow-right ms-1" />
          </Link>
        </div>
      </div>
    </div>
  );
}
