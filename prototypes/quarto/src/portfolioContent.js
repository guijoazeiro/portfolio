import pt from '../../../messages/pt.json' with {type:'json'}

// Same order as the Experience and Projects sections of the portfolio.
export const experiences=['First','Second','Third'].map(key=>pt.Experience[key])
export const projects=['First','Second','Third','Fourth'].map(key=>pt.Projects[key])
export const projectLinkLabel=project=>pt.Projects.ProjectLinkAriaLabel.replace('{project}',project.title)

export const tabs=[
  {id:'experience',name:'Experiências',file:'experiencias.md',heading:'Experiências profissionais'},
  {id:'projects',name:pt.Projects.h1,file:'projetos.md',heading:pt.Projects.h1}
]
export const initialTab=tabs[0]
export const initialJob=experiences[0].id
export const period=job=>job.startDate+' — '+job.endDate
