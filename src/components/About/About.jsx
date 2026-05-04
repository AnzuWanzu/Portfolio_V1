import React from "react";
import "./about.css";
import aboutImage from "../../assets/Images/About.jpg";

const About = () => {
  return (
    <section id="about">
      <h2>About Me</h2>
      <div className="image-container">
        <img src={aboutImage} alt="About" className="about-image" />
      </div>

      <p>
        Hello! I'm Mary Angeline Samson, a Computer Engineering student graduate
        specializing in web-developement at Mapua University. My tech stacks are
        for Full-stack development are React, Express.js, MongoDB, and Django with some dabble on
        Docker and CI/CD pipelines. I've gotten comfortable with Agile/SCRUM
        methodologies and really enjoy the collaborative aspect of software
        development - from code reviews to stand-ups.
      </p>
    </section>
  );
};

export default About;
