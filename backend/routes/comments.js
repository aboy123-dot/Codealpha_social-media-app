const express = require('express');
const router = express.Router();
const { 
    db, 
    findUserById, 
    findPostById, 
    getPostComments, 
    createComment,
    createNotification
} = require('../models/database');
const { verifyToken } = require('../middleware/auth'); // Import from middleware
// Add comment to post
router.post('/post/:postId', verifyToken, (req, res) => {
    try {
        const postId = parseInt(req.params.postId);
        const { content } = req.body;
        const userId = req.user.userId;
        
        const post = findPostById(postId);
        if (!post) {
            return res.status(404).json({
                success: false,
                message: 'Post not found'
            });
        }
        
        if (!content || content.trim().length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Comment content is required'
            });
        }
        
        const comment = createComment({
            postId,
            userId,
            content: content.trim()
        });
        
        // Add comment to post
        post.comments.push(comment.id);
        post.updatedAt = new Date().toISOString();
        
        // Create notification for post owner (if not commenting on own post)
        if (post.userId !== userId) {
            createNotification({
                userId: post.userId,
                type: 'comment',
                fromUserId: userId,
                postId: postId,
                content: `${req.user.username} commented on your post`
            });
        }
        
        const user = findUserById(userId);
        const commentWithUser = {
            ...comment,
            user: {
                id: user.id,
                username: user.username,
                name: user.name,
                profileImage: user.profileImage
            }
        };
        
        res.status(201).json({
            success: true,
            message: 'Comment added successfully',
            comment: commentWithUser
        });
        
    } catch (error) {
        console.error('Add comment error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error adding comment'
        });
    }
});

// Like/Unlike comment
router.post('/:commentId/like', verifyToken, (req, res) => {
    try {
        const commentId = parseInt(req.params.commentId);
        const userId = req.user.userId;
        
        const comment = db.comments.find(c => c.id === commentId);
        if (!comment) {
            return res.status(404).json({
                success: false,
                message: 'Comment not found'
            });
        }
        
        const likeIndex = comment.likes.indexOf(userId);
        let action = '';
        
        if (likeIndex === -1) {
            // Like the comment
            comment.likes.push(userId);
            action = 'liked';
        } else {
            // Unlike the comment
            comment.likes.splice(likeIndex, 1);
            action = 'unliked';
        }
        
        res.json({
            success: true,
            message: `Comment ${action} successfully`,
            likes: comment.likes.length,
            liked: action === 'liked'
        });
        
    } catch (error) {
        console.error('Like comment error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error updating comment like'
        });
    }
});

// Delete comment
router.delete('/:commentId', verifyToken, (req, res) => {
    try {
        const commentId = parseInt(req.params.commentId);
        const userId = req.user.userId;
        
        const commentIndex = db.comments.findIndex(c => c.id === commentId);
        if (commentIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Comment not found'
            });
        }
        
        const comment = db.comments[commentIndex];
        
        // Check if user owns the comment
        if (comment.userId !== userId) {
            const post = findPostById(comment.postId);
            // Allow post owner to delete comments on their post
            if (!post || post.userId !== userId) {
                return res.status(403).json({
                    success: false,
                    message: 'Not authorized to delete this comment'
                });
            }
        }
        
        // Remove comment
        db.comments.splice(commentIndex, 1);
        
        // Remove comment from post's comments array
        const post = findPostById(comment.postId);
        if (post) {
            const commentIndexInPost = post.comments.indexOf(commentId);
            if (commentIndexInPost !== -1) {
                post.comments.splice(commentIndexInPost, 1);
                post.updatedAt = new Date().toISOString();
            }
        }
        
        res.json({
            success: true,
            message: 'Comment deleted successfully'
        });
        
    } catch (error) {
        console.error('Delete comment error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error deleting comment'
        });
    }
});

module.exports = router;