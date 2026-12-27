-- Not every project moves like an experiment. A track is the list of stages that suits one kind of work: software follows
-- the development life cycle, a proof is checked, a design is released. Tracks and stages are rows, so a new one is an insert.
create table project_track (
    code        text primary key,
    name        text not null,
    description text not null,
    -- The kinds of update that make sense here.
    kinds       text[] not null,
    sort_order  int not null unique
);

-- Stage codes are unique across tracks, so a project's stage alone says which track it is on and the two can never disagree.
create table project_stage (
    code         text primary key,
    track_code   text not null references project_track,
    name         text not null,
    sort_order   int not null,
    -- A stage that makes a claim others should be able to check needs a link, and sometimes one kind of evidence.
    needs_link   boolean not null default false,
    needs_kind   text,
    kind_refusal text,
    unique (track_code, sort_order),
    check (needs_kind is null or (needs_link and kind_refusal is not null))
);

insert into project_track (code, name, description, kinds, sort_order) values
  ('RESEARCH', 'Scientific research', 'From a first idea through theory and experiment to a published result', '{NOTE,THEORY,SIMULATION,EXPERIMENT,REVIEW}', 1),
  ('SOFTWARE', 'Software development', 'The development life cycle, from planning to maintenance', '{NOTE,DESIGN,BUILD,TEST,RELEASE,REVIEW}', 2),
  ('ENGINEERING', 'Engineering and hardware', 'From a specification to a prototype that has been tested', '{NOTE,DESIGN,SIMULATION,BUILD,TEST,REVIEW}', 3),
  ('PROOF', 'Mathematics and theory', 'From a question to a proof that someone else has checked', '{NOTE,THEORY,REVIEW}', 4),
  ('HEALTH', 'Health and clinical study', 'A study with a protocol, ethical approval and participants', '{NOTE,DATA,ANALYSIS,REVIEW}', 5),
  ('SOCIETY', 'Social and policy study', 'Fieldwork, interviews, surveys, teaching or policy', '{NOTE,DATA,ANALYSIS,REVIEW}', 6),
  ('BUSINESS', 'Business or startup', 'From an opportunity to a product with customers', '{NOTE,DATA,BUILD,RELEASE,REVIEW}', 7),
  ('CREATIVE', 'Art, design and humanities', 'From a brief to finished work people can see', '{NOTE,DESIGN,BUILD,RELEASE,REVIEW}', 8);

insert into project_stage (code, track_code, name, sort_order, needs_link, needs_kind, kind_refusal) values
  ('IDEA', 'RESEARCH', 'Initial idea', 1, false, null, null),
  ('HYPOTHESIS', 'RESEARCH', 'Hypothesis', 2, false, null, null),
  ('THEORY', 'RESEARCH', 'Theoretical development', 3, false, null, null),
  ('MATHEMATICS', 'RESEARCH', 'Mathematical analysis', 4, false, null, null),
  ('COMPUTATION', 'RESEARCH', 'Computational development', 5, false, null, null),
  ('SIMULATION', 'RESEARCH', 'Simulation', 6, false, null, null),
  ('EXPERIMENT_PLANNED', 'RESEARCH', 'Experiment planned', 7, false, null, null),
  ('EXPERIMENT_RUNNING', 'RESEARCH', 'Experiment under way', 8, false, null, null),
  ('EXPERIMENT_RESULTS', 'RESEARCH', 'Experimental results', 9, true, 'EXPERIMENT', 'Experimental results need evidence from an experiment. A theory or a simulation is not one.'),
  ('REPLICATED', 'RESEARCH', 'Independently replicated or reviewed', 10, true, 'REVIEW', 'This stage needs a review or replication by someone outside the team.'),
  ('PUBLISHED', 'RESEARCH', 'Published or completed', 11, true, null, null),

  ('SW_PLANNING', 'SOFTWARE', 'Planning', 1, false, null, null),
  ('SW_REQUIREMENTS', 'SOFTWARE', 'Requirements analysis', 2, false, null, null),
  ('SW_DESIGN', 'SOFTWARE', 'System design', 3, false, null, null),
  ('SW_DEVELOPMENT', 'SOFTWARE', 'Development', 4, false, null, null),
  ('SW_TESTING', 'SOFTWARE', 'Testing', 5, false, null, null),
  ('SW_DEPLOYMENT', 'SOFTWARE', 'Deployment', 6, true, null, null),
  ('SW_MAINTENANCE', 'SOFTWARE', 'Maintenance', 7, true, null, null),

  ('ENG_PROBLEM', 'ENGINEERING', 'Problem definition', 1, false, null, null),
  ('ENG_SPECIFICATION', 'ENGINEERING', 'Requirements and specification', 2, false, null, null),
  ('ENG_CONCEPT', 'ENGINEERING', 'Concept design', 3, false, null, null),
  ('ENG_DETAIL', 'ENGINEERING', 'Detailed design', 4, false, null, null),
  ('ENG_ANALYSIS', 'ENGINEERING', 'Simulation and analysis', 5, false, null, null),
  ('ENG_PROTOTYPE', 'ENGINEERING', 'Prototype', 6, false, null, null),
  ('ENG_VALIDATED', 'ENGINEERING', 'Tested and validated', 7, true, 'TEST', 'This stage needs results from a test of the real thing. A design or a simulation is not one.'),
  ('ENG_PRODUCTION', 'ENGINEERING', 'In production or handed over', 8, true, null, null),

  ('PRF_QUESTION', 'PROOF', 'Question', 1, false, null, null),
  ('PRF_BACKGROUND', 'PROOF', 'Known results reviewed', 2, false, null, null),
  ('PRF_CONJECTURE', 'PROOF', 'Conjecture', 3, false, null, null),
  ('PRF_DRAFT', 'PROOF', 'Proof in progress', 4, false, null, null),
  ('PRF_WRITTEN', 'PROOF', 'Complete proof written', 5, true, null, null),
  ('PRF_CHECKED', 'PROOF', 'Checked by someone else', 6, true, 'REVIEW', 'This stage needs a review by someone outside the team.'),
  ('PRF_PUBLISHED', 'PROOF', 'Published', 7, true, null, null),

  ('HLT_QUESTION', 'HEALTH', 'Clinical question', 1, false, null, null),
  ('HLT_LITERATURE', 'HEALTH', 'Literature review', 2, false, null, null),
  ('HLT_PROTOCOL', 'HEALTH', 'Study protocol', 3, false, null, null),
  ('HLT_ETHICS', 'HEALTH', 'Ethical approval', 4, true, null, null),
  ('HLT_COLLECTION', 'HEALTH', 'Recruitment and data collection', 5, false, null, null),
  ('HLT_ANALYSIS', 'HEALTH', 'Analysis', 6, false, null, null),
  ('HLT_RESULTS', 'HEALTH', 'Results', 7, true, null, null),
  ('HLT_REVIEWED', 'HEALTH', 'Independently reviewed', 8, true, 'REVIEW', 'This stage needs a review by someone outside the team.'),
  ('HLT_PUBLISHED', 'HEALTH', 'Published', 9, true, null, null),

  ('SOC_QUESTION', 'SOCIETY', 'Research question', 1, false, null, null),
  ('SOC_LITERATURE', 'SOCIETY', 'Literature review', 2, false, null, null),
  ('SOC_DESIGN', 'SOCIETY', 'Study design and permissions', 3, false, null, null),
  ('SOC_COLLECTION', 'SOCIETY', 'Data collection', 4, false, null, null),
  ('SOC_ANALYSIS', 'SOCIETY', 'Analysis', 5, false, null, null),
  ('SOC_FINDINGS', 'SOCIETY', 'Findings', 6, true, null, null),
  ('SOC_REVIEWED', 'SOCIETY', 'Independently reviewed', 7, true, 'REVIEW', 'This stage needs a review by someone outside the team.'),
  ('SOC_PUBLISHED', 'SOCIETY', 'Published or put into practice', 8, true, null, null),

  ('BUS_OPPORTUNITY', 'BUSINESS', 'Opportunity', 1, false, null, null),
  ('BUS_RESEARCH', 'BUSINESS', 'Market research', 2, false, null, null),
  ('BUS_MODEL', 'BUSINESS', 'Business model', 3, false, null, null),
  ('BUS_PROTOTYPE', 'BUSINESS', 'First version', 4, false, null, null),
  ('BUS_PILOT', 'BUSINESS', 'Pilot with customers', 5, false, null, null),
  ('BUS_LAUNCHED', 'BUSINESS', 'Launched', 6, true, null, null),
  ('BUS_GROWING', 'BUSINESS', 'Growing', 7, true, null, null),

  ('ART_BRIEF', 'CREATIVE', 'Brief', 1, false, null, null),
  ('ART_REFERENCES', 'CREATIVE', 'Research and references', 2, false, null, null),
  ('ART_CONCEPT', 'CREATIVE', 'Concept', 3, false, null, null),
  ('ART_DRAFTS', 'CREATIVE', 'Drafts', 4, false, null, null),
  ('ART_REFINED', 'CREATIVE', 'Refinement', 5, false, null, null),
  ('ART_FINISHED', 'CREATIVE', 'Finished work', 6, true, null, null),
  ('ART_SHOWN', 'CREATIVE', 'Exhibited or published', 7, true, null, null);

-- The track a new project starts on when its owner does not choose one. A field a member adds starts as research.
alter table research_field add column track_code text not null default 'RESEARCH' references project_track;
update research_field set track_code = 'SOFTWARE' where slug = 'computer-science';
update research_field set track_code = 'ENGINEERING' where slug in ('electronics', 'engineering');
update research_field set track_code = 'PROOF' where slug = 'mathematics';
update research_field set track_code = 'HEALTH' where slug = 'medicine';
update research_field set track_code = 'SOCIETY' where slug in ('social-sciences', 'education', 'law-policy');
update research_field set track_code = 'BUSINESS' where slug = 'business';
update research_field set track_code = 'CREATIVE' where slug = 'arts-design';

alter table project drop constraint project_stage_check;
alter table project add foreign key (stage) references project_stage;
alter table project_update add foreign key (stage) references project_stage;
alter table project_update drop constraint project_update_kind_check;
alter table project_update add constraint project_update_kind_check
    check (kind in ('NOTE', 'THEORY', 'SIMULATION', 'EXPERIMENT', 'REVIEW', 'DESIGN', 'BUILD', 'TEST', 'RELEASE', 'DATA', 'ANALYSIS'));

-- Existing projects keep their stage. Only one that has not moved or recorded anything yet starts again on the track of its field.
update project p set stage = s.code
from research_field f join project_stage s on s.track_code = f.track_code and s.sort_order = 1
where f.id = p.field_id and p.stage = 'IDEA' and f.track_code <> 'RESEARCH'
  and not exists (select 1 from project_update u where u.project_id = p.id);
