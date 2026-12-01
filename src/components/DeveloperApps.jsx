import React from 'react';
import {
  FaExternalLinkAlt,
  FaClipboardList,
  FaFont,
  FaKey,
  FaNewspaper,
  FaCode,
  FaInstagram,
  FaImage,
  FaUserTie,
  FaUsers,
  FaWallet,
  FaHome,
} from 'react-icons/fa';
import { getAllApps } from '../mint-ui/all-apps';

const ICONS = {
  code: <FaCode size={20} className="app-icon-blue" />,
  password: <FaKey size={20} className="app-icon-emerald" />,
  tasks: <FaClipboardList size={20} className="app-icon-blue" />,
  text: <FaFont size={20} className="app-icon-purple" />,
  instagram: <FaInstagram size={20} className="app-icon-rose" />,
  news: <FaNewspaper size={20} className="app-icon-amber" />,
  image: <FaImage size={20} className="app-icon-blue" />,
  portfolio: <FaUserTie size={20} className="app-icon-blue" />,
  chintamani: <FaUsers size={20} className="app-icon-emerald" />,
  salary: <FaWallet size={20} className="app-icon-purple" />,
  shree: <FaHome size={20} className="app-icon-amber" />,
};

const APPS = getAllApps().map((app) => ({
  ...app,
  icon: ICONS[app.iconKey] || <FaExternalLinkAlt size={20} className="app-icon-blue" />,
}));

export default function DeveloperApps() {
  return (
    <div className="apps-page">
      <header className="apps-header">
        <h2>All Projects</h2>
        <p>Every active project in the workspace. Local links open the running dev servers; deployed links open the live sites.</p>
      </header>

      <div className="apps-grid">
        {APPS.map((app, idx) => (
          <a
            key={idx}
            href={app.url}
            target="_blank"
            rel="noopener noreferrer"
            className="app-card"
          >
            <div className="app-card-header">
              <div className="app-card-header-left">
                <div className="app-card-icon-wrapper">
                  {app.icon}
                </div>
                <div className="app-card-title-group">
                  <span className="app-card-tag">
                    {app.tag}
                  </span>
                  <h3 className="app-card-title">
                    {app.title}
                  </h3>
                </div>
              </div>
              <FaExternalLinkAlt size={14} className="app-card-external-icon" />
            </div>

            <p className="app-card-description">
              {app.description}
            </p>
          </a>
        ))}
      </div>
    </div>
  );
}
