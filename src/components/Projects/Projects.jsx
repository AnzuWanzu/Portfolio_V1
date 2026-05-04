import React from 'react';
import './projects.css';
import projectImage1 from '../../assets/Images/Projects/ChetGepeti.png';
import projectImage2 from '../../assets/Images/Projects/DYLIT.png';
import projectImage3 from '../../assets/Images/Projects/ResearchPaper.png';
import { DiReact, DiPython, DiJsBadge, DiGit } from 'react-icons/di';
import { FaResearchgate, FaRaspberryPi } from 'react-icons/fa'
import { RiTailwindCssFill } from "react-icons/ri"
import { SiVite,SiMongodb,SiExpress} from "react-icons/si";

const Projects = () => {
    return (
        <section id="projects">
            <h2>Projects</h2>
            <div className="projects-grid">
                                <a className="project-card-link" href="https://github.com/AnzuWanzu/ChetGepeti_AISaaS_ChatBot" target="_blank" rel="noopener noreferrer">
                                    <div className="project-card">
                    <img src={projectImage1} alt="Project" className="project-image" />
                    <h3>ChetGepeti</h3>
                    <p>A scholarly Elven Cryomancer AI chatbot from the world of Rivellon. My attempt of the bootleg version of ChatGPT (just a wrapper) </p>
                    <div className="tags">
                        <span className="tag react"><DiReact /> React</span>
                        <span className="tag vite"><SiVite /> Vite</span>
                        <span className="tag expressjs"><SiExpress /> Express.js</span>
                        <span className="tag mongodb"><SiMongodb /> MongoDB</span>
                    </div>
                  </div>
                </a>
                <a className="project-card-link" href="https://github.com/AnzuWanzu/DYLIT" target="_blank" rel="noopener noreferrer">
                  <div className="project-card">
                    <img src={projectImage2} alt="Project" className="project-image" />
                    <h3>DYLIT</h3>
                    <p>Did you lock-in today? A time tracker app for my technical exam</p>
                    <div className="tags">
                        <span className="tag react"><DiReact /> React</span>
                        <span className="tag tailwindcss"><RiTailwindCssFill /> Tailwind CSS</span>
                        <span className="tag vite"><SiVite /> Vite</span>
                        <span className="tag expressjs"><SiExpress /> Express.js</span>
                        <span className="tag mongodb"><SiMongodb /> MongoDB</span>
                    </div>
                  </div>
                </a>
                <a className="project-card-link" href="https://www.researchgate.net/publication/396567534_Physiotherapy_Exercises_Recognition_for_Scoliosis_Patients_with_Raspberry_Pi-Based_Computer_Vision" target="_blank" rel="noopener noreferrer">
                    <div className="project-card">
                        <img src={projectImage3} alt="Project" className="project-image" />
                        <h3>My Computer Engineering Thesis Paper</h3>
                        <p>This is my computer engineering thesis paper on Physiotherapy Exercises Recognition for Scoliosis Patients with Raspberry Pi-Based Computer Vision. Presented at the Imagine, Signal Processing, and Communications Conference and published in Researchgate on October 2025.</p>
                        <div className="tags">
                                <span className="tag python"><DiPython /> Python</span>
                                <span className="tag researchgate"><FaResearchgate /> ResearchGate</span>
                                <span className="tag raspberrypi"><FaRaspberryPi /> Raspberry Pi</span>
                        </div>
                    </div>
                </a>
            </div>
        </section>
    );
}

export default Projects;
