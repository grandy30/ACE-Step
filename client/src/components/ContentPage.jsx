import React, { useState, useEffect } from 'react';
import { getContent } from '../api';

function ContentPage() {
    const [content, setContent] = useState([]);

    useEffect(() => {
        const fetchContent = async () => {
            try {
                const response = await getContent();
                setContent(response.data.data);
            } catch (error) {
                console.error('Failed to fetch content', error);
            }
        };
        fetchContent();
    }, []);

    return (
        <div>
            <h2>Content</h2>
            <ul>
                {content.map((item) => (
                    <li key={item.id}>
                        <h3>{item.title}</h3>
                        <p>{item.description}</p>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default ContentPage;
